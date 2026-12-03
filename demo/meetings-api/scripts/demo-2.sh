#!/usr/bin/env bash
# Demo 2: the counter behind the key.
#
#   1. Four ~5,000-token requests with team A spend the 20,000/min ceiling.
#   2. The next request with team A answers 429 + Retry-After.
#   3. Team B, with a different key, answers 200 in the same minute.
#
# Run it from demo/meetings-api:
#   export KEY_A=...   # team A key (or AI_GATEWAY_KEY from .env)
#   export KEY_B=...   # team B key
#   ./scripts/demo-2.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

URL="${AI_GATEWAY_URL:?AI_GATEWAY_URL is not set}"
KEY_A="${KEY_A:-}"
KEY_B="${KEY_B:-}"
TOKENS="${TOKENS:-5000}"
MODEL="${AI_GATEWAY_MODEL:-chat}"

vault_secret() {
  local name="$1"
  local args=(--vault-name "$KEYVAULT_NAME" --name "$name" --query value -o tsv)
  if [ -n "${KEYVAULT_SUBSCRIPTION:-}" ]; then
    args+=(--subscription "$KEYVAULT_SUBSCRIPTION")
  fi
  az keyvault secret show "${args[@]}"
}

if [ -z "$KEY_A" ] && [ -n "${KEYVAULT_NAME:-}" ] && [ -n "${KEY_A_SECRET:-}" ]; then
  KEY_A=$(vault_secret "$KEY_A_SECRET")
fi
if [ -z "$KEY_B" ] && [ -n "${KEYVAULT_NAME:-}" ] && [ -n "${KEY_B_SECRET:-}" ]; then
  KEY_B=$(vault_secret "$KEY_B_SECRET")
fi
if [ -z "$KEY_A" ]; then
  KEY_A="${AI_GATEWAY_KEY:-}"
fi

if [ -z "$KEY_A" ] || [ -z "$KEY_B" ]; then
  echo "Set KEY_A/KEY_B or KEYVAULT_NAME + KEY_A_SECRET/KEY_B_SECRET in .env."
  exit 1
fi

body=$(mktemp)
small=$(mktemp)
headers=$(mktemp)
response=$(mktemp)
trap 'rm -f "$body" "$small" "$headers" "$response"' EXIT

python3 - "$TOKENS" "$MODEL" >"$body" <<'PY'
import json, sys
tokens = int(sys.argv[1])
text = "Reunion de prueba con decisiones y responsables. " * ((tokens * 4) // 50 + 1)
print(json.dumps({
    "model": sys.argv[2],
    "messages": [{"role": "user", "content": text[: tokens * 4]}],
    "max_tokens": 16,
}, ensure_ascii=False))
PY

printf '{"model":"%s","messages":[{"role":"user","content":"Responde solo: ok"}],"max_tokens":5}\n' "$MODEL" >"$small"

call() {
  local key="$1" file="$2"
  curl -sS -o "$response" -D "$headers" -w '%{http_code}' \
    -X POST "$URL" \
    -H "Authorization: Bearer $key" \
    -H 'Content-Type: application/json' \
    --data-binary @"$file"
}

echo "Team A: check the window"
status=$(call "$KEY_A" "$small")
if [ "$status" = "429" ]; then
  retry=$(grep -i '^retry-after:' "$headers" | tr -d '\r' | awk '{print $2}')
  wait_s="${retry:-30}"
  echo "  window is hot; waiting ${wait_s}s"
  sleep $((wait_s + 1))
  status=$(call "$KEY_A" "$small")
fi
echo "  preflight: HTTP $status"

echo "Team A: ${TOKENS}-token requests"
for i in 1 2 3 4 5 6; do
  status=$(call "$KEY_A" "$body")
  retry=$(grep -i '^retry-after:' "$headers" | tr -d '\r' || true)
  echo "  request $i: HTTP $status${retry:+ · $retry}"
  if [ "$status" = "429" ]; then
    break
  fi
done

echo "Team B: a different key in the same minute"
status=$(call "$KEY_B" "$small")
echo "  request 1: HTTP $status"

echo
echo "Open Monitoring on the gateway: tokens and cost are booked to each key."
