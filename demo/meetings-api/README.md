# meetings-api

The app the team already has in demo 1. It is **not** the generated reference implementation:
that one lives in `demo/ai-actas-bot` and comes from the platform template.

This app exists to show two states:

- **Before:** `/decisions/{id}` answers `501`. It has no project and no gateway key.
- **After:** the same endpoint calls the gateway alias and returns the structured minutes.

## Run

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload --port 8080
```

## Before AI

```bash
curl localhost:8080/meetings/c01
curl -i -X POST localhost:8080/decisions/c01   # 501
```

## After AI

The app talks to the **gateway alias**, not to the Foundry endpoint. Use the `alias_url`
from Terraform and the team key the form created:

```bash
export AI_GATEWAY_URL="https://<gateway-host>/openai/v1/chat/completions"
export AI_GATEWAY_KEY="<team key>"
export AI_GATEWAY_MODEL="chat"
uvicorn app:app --port 8080
curl -X POST localhost:8080/decisions/c01
```

Read the key without putting it in a file:

```bash
az rest --method post \
  --url "https://management.azure.com/.../apiKeys/<name>/listSecrets?api-version=2026-11-01" \
  --query primaryKey -o tsv
```

`AI_GATEWAY_URL` can be the full alias URL or a base URL; the app appends
`/openai/v1/chat/completions` when it is not there. The key is a secret: keep it in the
environment, never in this repository.

## Data

`meetings.json` contains two synthetic transcripts copied from the demo dataset. They have
names and decisions; they are not real meeting data.
