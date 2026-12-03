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

## Data

`meetings.json` contains two synthetic transcripts copied from the demo dataset. They have
names and decisions; they are not real meeting data.
