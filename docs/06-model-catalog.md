# 06 · The model catalog

A second form, so that a model can be published before a project asks for it.

## The problem this solves

The enablement template already fails closed on a model that does not exist:

```text
Deployment o4-mini does not exist in aifnd-…. Ask the platform team to add it to the
catalog before using it in a template.
```

That message is the dependency, written down. Today it is a dead end: the only way to
satisfy it is a Terraform change by the platform team and a full `apply`. This document
adds the form that closes the loop.

The rule the two forms encode:

> A project consumes capacity. It never creates it. Capacity is published once, with a
> name, a version and a ceiling, and then any number of projects can point at it.

One tension, stated up front. [00](00-architecture.md) says the portal is a catalog with a
form attached, not a control plane. A form that creates deployments makes it one, a little.
The boundary stays where it is only if the approved list, the SKU and the ceiling live in the
repository and the form merely executes them. The moment the allowlist exists only in a
Backstage field, the rule is unversioned and invisible in a pull request.

## What exists today

| Piece | State |
|---|---|
| `ai-agent` template | creates project, key, Key Vault secret, repo, catalog entry |
| `foundry:ensure-project` | checks the deployment exists; does not create it |
| `model` field | static `enum` of three models, only one of which is deployed |
| `tpm` field | collected, then ignored: the gateway policy is a global 20k per key |
| Deployments in `aifnd-…` | one: `gpt-4o-mini`, `DataZoneStandard`, capacity 1 (1k TPM) |
| Gateway | one model `gpt-4o-mini` and one alias `chat` |
| Quota available, `westeurope` | `gpt-4o` 0/300, `o4-mini` 0/300, `gpt-4o-mini` 1/1000 |

## The two forms

```text
Form A · publish a model            Form B · enable a project
─────────────────────────           ─────────────────────────
deployment (Foundry)                project (Foundry)
   │                                   │
model + alias (gateway)  ──────────▶ consumes the alias with a key
   │                                   │
catalog entry (optional)               key → Key Vault → repo → catalog
```

Run A when the capability does not exist. Run B as many times as projects.

### Form A · `ai-model`

| Field | Type | Notes |
|---|---|---|
| `alias` | string, `^[a-z][a-z0-9-]{2,30}$` | name of the deployment, the model and the alias: one identifier, three resources |
| `model` | enum | the approved list; `gpt-4o-mini`, `gpt-4o`, `o4-mini` |
| `version` | string | the Foundry model version; default per model, never guessed at runtime |
| `sku` | enum | `DataZoneStandard` by default; `GlobalStandard` only if the region offers it |
| `tpm` | integer | capacity requested; `capacity = max(1, ceil(tpm / 1000))` |
| `endpoint` | enum | `chat` → `/openai/v1/chat/completions`, `embeddings` → `/openai/v1/embeddings` |
| `owner` | `OwnerPicker` | who answers for the spend |

Steps:

1. `foundry:ensure-deployment`
2. `aigateway:ensure-endpoint`
3. `catalog:register` — optional, phase 2 (see below)

Outputs: `deployment`, `aliasUrl`, `model`, `capacity`.

### Form B · `ai-agent`

Unchanged, with two corrections:

- `model` stops being a static `enum` and becomes the published list. Phase 1: leave the
  enum and rely on `foundry:ensure-project`, which already fails closed. Phase 2: a picker
  over `kind: Resource, type: ai-model`.
- `tpm` moves to form A. The project does not allocate capacity; it consumes it. Removing
  the field is honest; keeping a field that nothing reads is how a form becomes theatre.

## Contracts

### `foundry:ensure-deployment`

Inputs: `deployment`, `model`, `version`, `sku`, `tpm`, `owner`.

Environment: `AZURE_SUBSCRIPTION_ID`, `FOUNDRY_RESOURCE_GROUP`, `FOUNDRY_ACCOUNT_NAME`
(the same three the project action already requires).

```http
PUT /subscriptions/{sub}/resourceGroups/{rg}/providers/Microsoft.CognitiveServices/accounts/{account}/deployments/{deployment}?api-version=2025-04-01-preview
```

```json
{
  "sku": { "name": "DataZoneStandard", "capacity": 20 },
  "properties": {
    "model": { "format": "OpenAI", "name": "gpt-4o", "version": "2024-11-20" }
  }
}
```

Rules:

- Capacity is `max(1, ceil(tpm / 1000))`: the SKU counts thousands of tokens per minute.
- Idempotent. A `GET` first: same model, version, SKU and capacity is a no-op.
- Changing the model or the version in place is **not** supported by the provider. Fail with
  a message that says to publish a new alias instead.
- Quota is pre-checked with `az cognitiveservices usage list -l <region>`; a 409 with
  `InsufficientQuota` is surfaced as-is, with the SKU and the region in the message.
- The output is the deployment name and the account endpoint. No key, ever.

The `api-version` must be confirmed against the provider before merging: the project action
uses `2025-04-01-preview` and deployments live on the same provider, but this is the one line
that is cheap to get wrong.

### `aigateway:ensure-endpoint`

Inputs: `alias`, `deployment`, `model`, `version`, `endpoint`.

Environment: `AZURE_SUBSCRIPTION_ID`, `AIGW_RESOURCE_GROUP`, `AIGW_NAME`.

Steps:

1. `GET .../workspaces/default/modelProviders` — require exactly one provider of type
   `Foundry`. More than one is a platform decision, not a form decision: fail.
2. `PUT .../modelProviders/{provider}/models/{alias}?api-version=2026-11-01`

```json
{
  "properties": {
    "displayName": "chat-reasoning",
    "description": "Published from the golden path",
    "deployment": {
      "resourceId": "/subscriptions/…/accounts/aifnd-…/deployments/chat-reasoning",
      "modelName": "o4-mini",
      "modelVersion": "2025-04-16"
    },
    "endpoints": [
      { "api": "v1/chat/completions", "path": "/openai/v1/chat/completions" }
    ]
  }
}
```

3. `PUT .../workspaces/default/aliases/{alias}?api-version=2026-11-01`

```json
{
  "properties": {
    "aliasName": "chat-reasoning",
    "description": "Stable name served by the gateway",
    "backendModels": [
      { "resourceId": "…/models/chat-reasoning", "priority": 0, "weight": 1 }
    ],
    "selectionOrder": ["priority"]
  }
}
```

Rules:

- `endpoints` is not decoration: without the mapping the gateway has a URL but no route and
  answers `404 Resource not found`. Chat and embeddings map to different paths.
- Both PUTs are idempotent. Re-running with the same body is a no-op.
- The alias URL is read from `properties.gatewayEndpoints` of the response, never built by
  hand: the host carries a generated suffix.
- A key created by form B opens every alias published on the gateway. The key identifies the
  caller, not the endpoint. Do not promise per-endpoint keys: those are APIM products and
  subscriptions, a different product.

## The capacity invariant

The deployment capacity is the total for all callers. The gateway policy divides it per key.

```text
sum(per-key limits) ≤ deployment capacity
```

Today the gateway limit is a global 20k per key and the deployment has 1k, so the deployment
throttles first and the policy never fires. Two ways to fix it, and the choice is deliberate:

- **Phase 1**: the model form allocates capacity, the gateway keeps a global ceiling. Say it
  out loud: the ceiling is a safety net, not a quota.
- **Phase 2**: a per-key override, written by a new `aigateway:ensure-key-policy` action.
  Then the sum of overrides must be checked against the deployment capacity before the key
  is created.

Do not ship phase 1 with the `tpm` field in form B. A field that nobody reads is worse than
no field.

## Catalog entry (phase 2)

The picker in form B needs a source. Recommended shape, in this order of preference:

1. A `kind: Resource, type: ai-model` entity per published model, with `spec.alias`,
   `spec.deployment`, `spec.model`, `spec.version`, `spec.endpoint`, `spec.owner`.
   Registered by a location in `platform/models/*.yaml`, not by the form: platform changes
   go through a pull request, which is the rule in `platform/README.md`.
2. The form opens that pull request with `publish:github:pull-request` and a workflow applies
   it. Slower, but the exception lives in a file instead of a portal.
3. Not recommended: writing straight to the catalog from the action. It works, it is the
   shortest path, and it makes the catalog a side effect of a button.

If phase 2 is not ready, phase 1 still works: the `enum` plus the fail-closed check tells the
truth, and the missing model is what the demo shows.

## Permissions

| Identity | Role | Scope |
|---|---|---|
| Backstage backend | `Cognitive Services Contributor` | the Foundry account |
| Backstage backend | role with `aigateways/*/write` | the gateway (already needed for the key) |
| Gateway identity | `Cognitive Services User` | the Foundry account (already assigned) |

The deployment is created by the Backstage identity, not by Terraform. That is a change in
who owns the resource: Terraform still owns the account and the network, and stops owning the
deployments. Say it in the PR, because a future `terraform apply` that tries to manage the
same deployment will fight the form.

## Demo runbook

Two acts, and this is where the dependency becomes visible.

| # | Minute | Action | What it proves |
|---|---|---|---|
| 1 | 0:00 | form B with `o4-mini`, which is not deployed | the platform refuses to enable what it cannot serve |
| 2 | 1:30 | form A: publish `chat-reasoning` (`o4-mini`, 20k) | a model is published without a Terraform change |
| 3 | 4:30 | form B again with `chat-reasoning` | the project now has the capability |
| 4 | 7:30 | call `/decisions` with the new key | the alias answers, and the key is what is attributed |

Budget 8 minutes. It replaces the current demo 1, not the gate: the gate stays demo 2.

Failure modes to rehearse: the deployment takes one to three minutes; the portal caches the
template for about a minute after a redeploy; the first form run needs a warm Backstage.

## Acceptance criteria

- Form A creates a deployment and an alias, and the alias answers `200` with a key from form B.
- Running form A twice with the same input creates nothing new and does not fail.
- Form B with an unpublished model fails at the project step with the deployment message and
  does not create the repository.
- Form B with a published model completes all five steps.
- No key value appears in any output, log or state.
- The alias URL is read from the API response, not assembled from strings.
- `terraform plan` after a form A run does not try to delete or recreate the deployment.

## Work breakdown

| # | Work | Estimate |
|---|---|---|
| W1 | `foundry:ensure-deployment` + tests | 2–3 h |
| W2 | `aigateway:ensure-endpoint` + tests | 2–3 h |
| W3 | `ai-model` template and fields | 1 h |
| W4 | form B: drop `tpm`, keep the fail-closed check | 30 min |
| W5 | register the actions in the Backstage backend and redeploy | 1 h |
| W6 | rehearsal with a real deployment and the demo script | 1 h |

Seven to nine hours, plus the Backstage deployment pipeline. It is a day's work, not an
evening's.

## Blockers and open questions

1. **The Backstage application is not in this repository.** Only the template and the actions
   live here; the portal is built and deployed elsewhere. W5 needs that repository.
2. Who owns the approved list: `platform/models.yaml` or the template `enum`?
3. `DataZoneStandard` or `GlobalStandard` as the default SKU, given the region and the
   model?
4. Per-project aliases (`<project>-chat`) or shared aliases? Shared is simpler and the key
   already attributes the caller; per-project aliases multiply models for no security gain.
5. What happens when a model is retired: the alias moves to another deployment (that is what
   aliases are for), or the alias is deleted and the projects are told?

## Not in scope

- APIM classic: APIs, operations, products, subscriptions, per-endpoint keys.
- Per-project deployments. The deployment belongs to the account; the project gets a key, a
  policy and an attribution.
- Deleting a deployment when the last project stops using it. Retirement is a runbook, not a
  button.
