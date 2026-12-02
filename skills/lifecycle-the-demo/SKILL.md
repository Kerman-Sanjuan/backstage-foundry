---
name: lifecycle-the-demo
description: Take the demo's Azure resources up, check them or take them down. Use when the user says "bring the demo up", "turn the Azure side on", "is the gateway still there", "tear it down", "the alias answers 404", "up failed with FlagMustBeSetForRestore", or when a rehearsal needs the Foundry account, the gateway and the keys to exist and to stop costing money afterwards.
---

# Lifecycle the demo

The demo needs real Azure resources for a few days and then they must be gone. That is not a
deployment, it is a **lifecycle**: Terraform in `infra/azure/terraform`, driven by one manually
dispatched workflow, `.github/workflows/demo-azure.yml`. Nothing in this folder runs on a push,
because a push that creates a gateway is a push that spends money.

Three actions, all of them typed by a person:

| Action | What it really does | Takes |
|---|---|---|
| `up` | creates the Foundry account and one deployment, the AI Gateway, the model provider and alias, the four policies, two team keys and the budget | 8–10 min |
| `status` | read-only: Terraform outputs, what Azure says exists, the policies in force, when each key dies | under a minute |
| `down` | `terraform destroy`, then waits until no demo resource is left. **The resource group stays** | 8–10 min |

```bash
gh workflow run demo-azure.yml -f action=up -f alert_email=you@example.com
gh workflow run demo-azure.yml -f action=status
gh workflow run demo-azure.yml -f action=down -f confirm=rg-ksm-acl-aigw-we-01
```

`resource_group`, `suffix` and `region` default to `rg-ksm-acl-aigw-we-01`, `ksm-aigw-we-01` and
`westeurope`, so the only thing normally typed is the action. `down` refuses to run unless the group
name is typed in `confirm`: it is the one input that says what is about to be deleted.

## Before the first `up`: what the pipeline cannot do for itself

Run through this list once, and only once, before blaming the workflow for anything:

1. **The federated credential is bound to `main`.** Its subject carries the numeric IDs
   (`repo:Kerman-Sanjuan@57189534/backstage-foundry@1461193113:ref:refs/heads/main`), so a
   `workflow_dispatch` from a feature branch fails at login with `AADSTS700213`, not with an
   error about Azure. Merge first, then dispatch.
2. **The resource group exists.** It is Kerman's, not Terraform's: Terraform reads it with
   `data "azurerm_resource_group"` and never deletes it. `bootstrap.sh` creates it if missing.
3. **The state storage account exists**, in that same group, as
   `sttf` + the group name without `rg-` or dashes (`sttfksmaclaigwwe01`). `bootstrap.sh` creates
   it, with versioning on and shared key access off.
4. **The three resource providers are registered** (`Microsoft.ApiManagement`,
   `Microsoft.CognitiveServices`, `Microsoft.Storage`). That is a subscription-level action, so it
   lives in the bootstrap and the workflow only checks it.
5. **The three GitHub variables are set** — `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`,
   `AZURE_SUBSCRIPTION_ID`. There is no client secret anywhere: `id-token: write` plus
   `ARM_USE_OIDC=true` is the whole authentication story.
6. **The app is `Owner` of the group** and `Storage Blob Data Contributor` on the state account.
   `Contributor` dies on the first `apply`, because the stack creates one role assignment (the
   gateway's identity over Foundry).

If a step is missing, the **first step of the run says so and exits with the exact command**,
rather than failing halfway through an `apply`. Read that step before reading the Terraform log.

```bash
gh run view <id> --log | sed -n '/Check the providers and the state/,/Terraform init/p'
```

## `up`, in order, and what a green run actually proves

`Confirm` is skipped · OIDC login · providers and state checked · model version **and** SKU
resolved from the region · key expiry resolved from `ttl_days` · init · **purge a soft-deleted
account if the name is taken** · plan · apply · **PATCH the workspace policies and read them back**
· **call the alias with a real key** · run summary.

The last two steps are the ones that make the run meaningful:

- `/aigateways/{name}/workspaces/default` accepts `GET` and `PATCH` only, so `azapi` cannot own the
  policies (it creates with `PUT` and earns a 405). Terraform holds the numbers as an output and the
  workflow PATCHes them. A 200 on the PATCH is not enforcement: the same step GETs them back and
  prints the four policies.
- **A resource that exists is not a gateway that answers.** The run POSTs to the published alias with
  `team-a` and fails unless it gets a 200 with `usage.total_tokens > 0`. A fresh gateway 404s for a
  while, so that call retries eight times, fifteen seconds apart. Green here means the demo traffic
  path is real.

What to copy out of the run summary, and nothing else:

| Value | Why it matters |
|---|---|
| `alias_url` | it is what the client calls. **The host is regenerated on every `up`**, so a URL kept in a note points at a gateway that no longer exists |
| `gateway_hostname`, `model` | to show on screen |
| key names and `key_expiration` | `ttl_days` defaults to 7: a forgotten teardown stops working on its own |

Key **values** never appear: ARM generates them and does not return them, they are not in the state
file, and the repo is public. To read one, on demand — with an empty body, or ARM answers something
that is not JSON and `primaryKey` comes back blank:

```bash
az rest --method post --headers "Content-Length=0" \
  --url "https://management.azure.com/subscriptions/<sub>/resourceGroups/rg-ksm-acl-aigw-we-01/providers/Microsoft.ApiManagement/aigateways/gw-ksm-aigw-we-01/apiKeys/team-a/listSecrets?api-version=2026-11-01" \
  --query primaryKey -o tsv
```

## `status`: the cheap question

Answers "is the Azure side up?" without creating anything, and it is the step to run before a
rehearsal. It prints the outputs, `az resource list` for the group, the policies in force and the
key table. Empty outputs with an empty resource list means `up` has never run or `down` already
emptied it — those two look identical here, so read the resource list, not the outputs.

## `down`, and the three things Azure does not let you do

```bash
gh workflow run demo-azure.yml -f action=down -f confirm=rg-ksm-acl-aigw-we-01
```

Then: `terraform destroy` (retried three times, 45 s apart), and a loop that every 15 s counts the
gateways and Foundry accounts left in the group, up to forty times. It closes with *"Demo resources
gone. The resource group is still there, as it should be."* — **not** with `az group exists`, which
returns `true` for ever because the group was never Terraform's. A job accepted is not a teardown
done; watch that last line.

- **An account with projects inside cannot be deleted** (`409 CannotDeleteResource ... while nested
  resources exist`). The projects are created by the Backstage form, so they are not in the state.
  A `terraform_data` that depends on the account lists and deletes them in a `when = destroy`
  provisioner. That provisioner only exists if it was applied before: if `down` dies on the 409,
  run `up` once (to put it in the state) and then `down`.
- **Deleting a project blocks its account for a moment** (`409 RequestConflict: Another operation is
  being performed on the parent resource`). It clears on its own; that is what the three attempts are
  for. `destroy` is idempotent, so retrying costs nothing.
- **A destroyed account keeps its name in the regional recycle bin.** The next `up` fails with
  `409 FlagMustBeSetForRestore`. `up` purges it as a preflight and, if the identity cannot, writes a
  warning instead of letting Terraform fail with an unreadable 409. Purging
  (`.../locations/<region>/deletedAccounts/delete`) is **subscription-scoped**: `Owner` on the group
  does not cover it. Grant it once with `infra/azure/grant-lifecycle.sh`, or purge by hand in the
  portal (*Azure AI services → Manage deleted resources*). `restore: true` is not the shortcut: it
  brings the resource back and the `apply` then collides with `already exists`.

## Rules that keep this honest

- **Never `terraform apply` or `destroy` in front of an audience.** The lifecycle takes minutes; the
  demo is a client calling an alias that already exists.
- The local path in `infra/azure/README.md` uses **the same state file** as CI. The workflow's
  `concurrency` group only serialises runs of the workflow, so do not drive Terraform from a laptop
  while a run is in flight.
- **One dispatch at a time per suffix.** Two parallel `up`s fight over the same state and the same
  names; `concurrency: demo-azure-<suffix>` stops it, and so does not clicking twice.
- **`down` before you leave for the day.** The keys expire on their own, the resources do not.
- Every input needed **only** by `up` (the budget email) has a default, because a `destroy` validates
  the whole configuration: a required email makes the teardown die with an error about a notification
  contact list, which has nothing do with what it was deleting.

## Verify without a subscription

Cheap, offline, and enough after editing the Terraform or the workflow:

```bash
cd infra/azure/terraform && terraform fmt -check && terraform init -backend=false && terraform validate
bash -n infra/azure/bootstrap.sh && bash -n infra/azure/grant-lifecycle.sh
python3 -c "import yaml;yaml.safe_load(open('.github/workflows/demo-azure.yml'));print('ok')"
```

`validate` is not an `apply`: it says the configuration is coherent, not that Azure accepted it.
Say that difference out loud instead of presenting it as a deploy.

## Where it is documented

- `infra/azure/README.md` — the design, the one-time setup, and how to run it from a laptop.
- `skills/rehearse-the-demo/SKILL.md` — what has to be up on the day, and when to switch to a
  recording.
- `docs/` — why the boundary is drawn where it is.
