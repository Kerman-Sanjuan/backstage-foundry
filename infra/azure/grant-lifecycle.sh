#!/usr/bin/env bash
# One more thing the pipeline cannot do for itself, and the reason it exists: a Cognitive
# Services account name is reserved while it is soft-deleted, and purging it is a
# subscription-level action (`.../locations/<region>/deletedAccounts/<name>`). Owner on the
# resource group does not include it, so `up -> down -> up` would fail on the second up
# with a name that is still in the recycle bin.
#
# Run it once, signed in as a human, and then the whole lifecycle is the pipeline's:
#
#   ./infra/azure/grant-lifecycle.sh --resource-group rg-ksm-acl-aigw-we-01 \
#       --app-id <APPLICATION_ID> --account aifnd-ksm-aigw-we-01 --location spaincentral
#
# Two options:
#   --minimal   a custom role with only read + purge, instead of Contributor on the whole
#               subscription. Tighter, one more moving part (a role definition to keep).
#   --no-purge  skip the purge of an account that is already in the recycle bin.
#
# It touches nothing else: no Owner, no app registration, no other role of the app.
set -euo pipefail

APP_ID=""
RG=""
ACCOUNT=""
LOCATION=""
MODE="contributor"
DO_PURGE=1

while [ $# -gt 0 ]; do
  case "$1" in
    --app-id)         APP_ID="$2"; shift 2 ;;
    --resource-group) RG="$2"; shift 2 ;;
    --account)        ACCOUNT="$2"; shift 2 ;;
    --location)       LOCATION="$2"; shift 2 ;;
    --minimal)        MODE="minimal"; shift ;;
    --no-purge)       DO_PURGE=0; shift ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

if [ -z "$APP_ID" ] || [ -z "$RG" ] || [ -z "$ACCOUNT" ]; then
  echo "Usage: $0 --resource-group <rg> --app-id <APPLICATION_ID> --account <foundry account>" >&2
  echo "          [--location <region of the soft-deleted account>] [--minimal] [--no-purge]" >&2
  exit 2
fi

SUB_ID="$(az account show --query id -o tsv)"
SP_OBJECT_ID="$(az ad sp show --id "$APP_ID" --query id -o tsv)"
echo "Subscription: $SUB_ID"
echo "App:          $APP_ID ($SP_OBJECT_ID)"

echo
echo "== 1/2  Permission to purge a soft-deleted model account"
if [ "$MODE" = "minimal" ]; then
  ROLE_NAME="Cognitive Services account purger (demo)"
  ROLE_ID="$(az role definition list --name "$ROLE_NAME" --query "[0].name" -o tsv 2>/dev/null || true)"
  if [ -z "$ROLE_ID" ] || [ "$ROLE_ID" = "None" ]; then
    cat > role.json <<'JSON'
{
  "Name": "Cognitive Services account purger (demo)",
  "Description": "Read model accounts and purge the soft-deleted ones, so a name can be reused after a destroy.",
  "Actions": [
    "Microsoft.CognitiveServices/accounts/read",
    "Microsoft.CognitiveServices/locations/deletedAccounts/delete",
    "Microsoft.CognitiveServices/locations/deletedAccounts/read",
    "Microsoft.Resources/subscriptions/resourceGroups/read"
  ],
  "NotActions": [],
  "AssignableScopes": ["/subscriptions/SUB_ID"]
}
JSON
    sed -i "s|/subscriptions/SUB_ID|/subscriptions/$SUB_ID|" role.json
    ROLE_ID="$(az role definition create --role-definition role.json --query name -o tsv)"
    rm -f role.json
    echo "Custom role created: $ROLE_ID"
  else
    echo "Custom role already exists: $ROLE_ID"
  fi
  ROLE_ARG="$ROLE_ID"
else
  ROLE_ARG="Contributor"
  echo "Using the built-in Contributor role at subscription scope."
  echo "Broad, but this is a demo subscription and it removes every future 403 of this kind."
fi

az role assignment create \
  --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
  --role "$ROLE_ARG" --scope "/subscriptions/$SUB_ID" -o none 2>/dev/null \
  && echo "Granted at subscription scope" \
  || echo "Already granted"

echo
echo "== 2/2  Purge the account left in the recycle bin"
if [ "$DO_PURGE" = 0 ]; then
  echo "Skipped (--no-purge)."
else
  if [ -z "$LOCATION" ]; then
    echo "No --location given: pass the region where the account was deleted."
    echo "List what is waiting: az cognitiveservices account list-deleted -o table"
    exit 1
  fi
  # Deleting an account that is not there is fine; the goal is the state afterwards.
  if az cognitiveservices account purge \
      --location "$LOCATION" --resource-group "$RG" --name "$ACCOUNT" -o none 2>/dev/null; then
    echo "Purged $ACCOUNT in $LOCATION"
  else
    echo "Nothing to purge for $ACCOUNT in $LOCATION (already gone, or never existed)"
  fi
fi

echo
echo "== What the app can do now"
az role assignment list --assignee "$SP_OBJECT_ID" --all \
  --query "[].{role:roleDefinitionName, scope:scope}" -o table || true

cat <<CONFIG

---------------------------------------------------------------
Next: Actions > demo azure > Run workflow > action: up
The lifecycle is the pipeline's from here: up creates, down deletes and purges,
and the next up can reuse the same names.
---------------------------------------------------------------
CONFIG
