#!/usr/bin/env bash
# Run the app first: make run
set -euo pipefail
cd "$(dirname "$0")"

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

BASE_URL="${BASE_URL:-http://localhost:8080}"
say() { printf '\n== %s ==\n' "$1"; }

if ! curl -sS "$BASE_URL/health" >/dev/null 2>&1; then
  echo "The app is not answering on $BASE_URL. Start it with: make run"
  exit 1
fi

say "health"
curl -sS "$BASE_URL/health"
echo

say "meeting c01"
curl -sS "$BASE_URL/meetings/c01" | python3 -m json.tool --no-ensure-ascii | sed -n '1,10p'

say "decisions c01: before AI"
status=$(curl -sS -o /tmp/meetings-decisions.json -w '%{http_code}' -X POST "$BASE_URL/decisions/c01")
echo "HTTP $status"
cat /tmp/meetings-decisions.json
echo

if [ -n "${AI_GATEWAY_URL:-}" ] && [ -n "${AI_GATEWAY_KEY:-}" ]; then
  say "decisions c01: with the gateway"
  curl -sS -X POST "$BASE_URL/decisions/c01" | python3 -m json.tool --no-ensure-ascii
else
  echo
  echo "Fill AI_GATEWAY_URL and AI_GATEWAY_KEY in .env, restart the app, and run this again."
  echo "The first call is the 501; the second is the 200."
fi
