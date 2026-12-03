# meetings-api

The app the team already has in demo 1. It is **not** the generated reference implementation:
that one lives in `demo/ai-actas-bot` and comes from the platform template.

This app exists to show two states:

- **Before:** `/decisions/{id}` answers `501`. It has no project and no gateway key.
- **After:** the same endpoint calls the gateway alias and returns the structured minutes.

## Run

```bash
make install
cp .env.example .env     # fill AI_GATEWAY_URL and AI_GATEWAY_KEY
make run                 # http://localhost:8080
```

The app loads `.env` on start. With the gateway values empty, it stays at `501`.

```bash
make example             # health, /meetings, the 501
make test                # offline tests with a fake gateway
```

## Before AI

```bash
curl localhost:8080/meetings/c01
curl -i -X POST localhost:8080/decisions/c01   # 501
```

## After AI

The app talks to the **gateway alias**, not to the Foundry endpoint. Put the `alias_url`
from Terraform and the team key the form created in `.env`:

```dotenv
AI_GATEWAY_URL=https://<gateway-host>/openai/v1/chat/completions
AI_GATEWAY_KEY=<team key>
AI_GATEWAY_MODEL=chat
```

Restart the app and run the example again:

```bash
make run
make example
```

`AI_GATEWAY_URL` can be the full alias URL or a base URL; the app appends
`/openai/v1/chat/completions` when it is not there. The key is a secret: `.env` is ignored
by git, never commit it.

Read the key from Key Vault, where the platform template leaves it:

```bash
az keyvault secret show \
  --vault-name <vault> \
  --name aigateway-<project> \
  --query value -o tsv
```

Paste that value into `AI_GATEWAY_KEY` in `.env`. Read it straight from the gateway only if
you are debugging the platform:

```bash
az rest --method post \
  --url "https://management.azure.com/.../apiKeys/<name>/listSecrets?api-version=2026-11-01" \
  --query primaryKey -o tsv
```

## Demo 2: the counter

The same gateway, two keys, one ceiling. Put this in `.env`:

```dotenv
KEYVAULT_SUBSCRIPTION=<subscription-id>
KEYVAULT_NAME=kv-ksm-aigw-we-01
KEY_A_SECRET=aigateway-team-b
KEY_B_SECRET=aigateway-team-c
```

Then:

```bash
make demo2
```

The script reads `KEY_A` from `KEY_A_SECRET` (falling back to `AI_GATEWAY_KEY`), and `KEY_B`
from `KEY_B_SECRET`, using your `az` login. No exports and no keys in the shell. It sends
~5,000-token requests with `KEY_A` until the 20,000 tokens/minute ceiling bites, prints the
`429` and its `Retry-After`, then calls with `KEY_B` in the same minute and prints `200`.
Keys and values are never printed.

If the first request is already `429`, the key is hot from an earlier test. Wait 60 seconds
and run it again; the counter is a one-minute window.

Open Monitoring on the gateway to show tokens and cost booked **per key**.

## Data

`meetings.json` contains two synthetic transcripts copied from the demo dataset. They have
names and decisions; they are not real meeting data.
