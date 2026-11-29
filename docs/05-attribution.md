# 05 · Attribution

The fourth jump: from an invoice with no owner to a number a team recognises as theirs.

## Two questions, not one

| Question | Who asks | Answered by |
|---|---|---|
| Why did this answer come out wrong? | the engineer | traces, per request, in the project |
| How much does team X spend on application Y? | the business | token counters at the gateway, per caller |

Trying to answer both from one place produces a dashboard nobody uses. Foundry's OTel
traces answer the first. The gateway answers the second, because it is the only component
that sees a caller identity on every request.

## Tokens, not requests

A 200-token answer and a 30 000-token summary are one request each. Any limit expressed in
requests is a limit on nothing.

The gateway that the talk uses is **Azure AI Gateway**, its own resource
(`Microsoft.ApiManagement/aigateways`), and its policies are **JSON**. This is
`platform/policies/ai-gateway-policies.json`, in full:

```json
[
  { "type": "tokenLimit", "scope": "workspace",
    "count": 20000, "period": "minute", "counterKey": ["identity"] },
  { "type": "requestRateLimit", "scope": "workspace",
    "count": 120, "period": "minute", "counterKey": ["identity"] },
  { "type": "costLimit", "id": "team-monthly-spend",
    "scope": "workspace", "amount": 25,
    "period": "month", "counterKey": ["identity"] },
  { "type": "costLimit", "id": "gateway-monthly-spend",
    "scope": "workspace", "amount": 5,
    "period": "month", "counterKey": [] }
]
```

Four policies, three ideas:

- **`counterKey: ["identity"]` gives one counter per caller.** The limit and the spend
  belong to a team, not to the gateway as a whole. A caller over the rate gets `429` with
  `Retry-After` and the backend is never called.
- **A shared counter is `counterKey: []`.** That is the ceiling nobody walks past: five
  dollars a month for the whole gateway, which is what makes the demo safe to leave up.
- **The two policies with a month are money, not requests.** This is not a preference: the
  service validates `period` per policy type. `costLimit` takes `hour, day, week, month,
  year`; `requestRateLimit` takes `minute, hour, day` or an ISO 8601 duration, and its
  renewal window cannot exceed 300 seconds. A monthly *request* quota cannot be expressed,
  so the monthly guarantee is the cost ceiling and the request policy is a rate (120 a
  minute) that only stops hammering.

`costLimit` is an **estimate** (the documentation says admitted or concurrent requests can
overshoot it). It is a fence, not an accountant.

## The key is the counter

A runtime API key is what the template creates for the team. It is also the thing that gets
counted, so the key name travels with the cost report and with the telemetry.

Two things to say out loud, because someone will ask:

- **The key identifies the caller, it does not scope permissions.** One key gives access to
  everything published on that gateway. Per-resource permissions are Entra ID, not the key.
- **So the key is a secret, not config.** It goes to the vault, it has an expiry, and the
  platform template never returns it: it returns the key *name*.

## The state of the tooling, as of late 2026

This moved during 2026, and the talk has to reflect it:

- **Azure AI Gateway**: GA since 17-nov-2026 as its own resource, API `2026-11-01`, JSON
  policies. Free until 1-ene-2027 (10 000 requests per gateway per month), billing after
  that. There is still no `az aigateway` extension in the index: the demo talks to the REST
  contract from Terraform and from `az rest`, which is the honest state of the tooling.
- **APIM as an AI gateway**: still supported, not deprecated. Its policies are XML
  (`llm-token-limit`), and the `AIGateway` SKU of APIM only keeps existing resources alive
  until 15-ene-2027.
- **Token limits are no longer created or edited in the Foundry portal.** Existing settings
  remain visible read-only; changes are made in the gateway policy or through code.
- **Private networking is not GA**: inbound private link, VNet outbound integration and the
  gateway-as-a-connection-inside-Foundry are all preview. Do not sell a closed private path
  end to end.

That last bullet is worth saying in a room full of Azure architects: if your slide says
"configure the token limit in Foundry", it is out of date. It is a policy now.

## Why a gateway and not just Foundry's quotas

Foundry already has deployment rate limits, PTU spillover, RBAC, content filters and cost
visibility. For a single-team workload that is enough, and adding a gateway adds a runtime
dependency for no gain.

A gateway earns its place when several callers **share** model capacity and you need:

- per-caller limits on a shared deployment
- attribution by caller identity across projects and teams
- stable aliases instead of coupling applications to backend model names
- consistent policy across providers and agent frameworks

> If you cannot say which team spent what, you do not have a platform. You have a shared
> credit card.

## The honest caveat

Gateway controls apply only to traffic routed through the gateway. A team that keeps a key
to the model endpoint bypasses every policy you wrote. Closing that is not a gateway
feature: it is `local_auth_enabled = false` on the Foundry resource plus RBAC, and Azure
Policy to deny direct model deployments in spoke projects.
