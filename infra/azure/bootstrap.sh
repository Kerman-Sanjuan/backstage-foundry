#!/usr/bin/env bash
# One-time setup for the demo pipeline. Run it once per repository, signed in as a human
# (Owner, or Contributor + User Access Administrator, and allowed to edit app registrations).
#
#   ./infra/azure/bootstrap.sh --app-id <APPLICATION_ID> --email you@example.com
#
# It does the four things Terraform and GitHub cannot do for themselves:
#   1. the state backend (a storage account outside the resource group that gets destroyed)
#   2. the service principal of the app registration, if it does not exist yet
#   3. the permissions the pipeline needs
#   4. a federated credential for THIS repository, so no client secret is ever stored
#
# It never touches the other federated credentials of the app: event-driven-acl keeps
# working. Names follow that stack: rg-ksm-acl-tfstate-we-01, sttfksmaclaigwwe01.
set -euo pipefail

APP_ID=""
EMAIL=""
REPO="Kerman-Sanjuan/backstage-foundry"
BRANCH="main"
LOCATION="westeurope"

# Fixed by convention, not by argument: one stack, one state.
STATE_RG="rg-ksm-acl-tfstate-we-01"
STATE_SA="sttfksmaclaigwwe01"
CONTAINER="tfstate"

while [ $# -gt 0 ]; do
  case "$1" in
    --app-id)   APP_ID="$2"; shift 2 ;;
    --email)    EMAIL="$2"; shift 2 ;;
    --repo)     REPO="$2"; shift 2 ;;
    --branch)   BRANCH="$2"; shift 2 ;;
    --location) LOCATION="$2"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

if [ -z "$APP_ID" ] || [ -z "$EMAIL" ]; then
  echo "Usage: $0 --app-id <APPLICATION_ID> --email <address> [--repo owner/repo] [--branch main]" >&2
  exit 2
fi

SUB_ID="$(az account show --query id -o tsv)"
TENANT_ID="$(az account show --query tenantId -o tsv)"
echo "Subscription: $SUB_ID ($(az account show --query name -o tsv))"
echo "Tenant:       $TENANT_ID"
echo "App:          $APP_ID"

echo
echo "== 1/4  State resource group and storage account"
az group create -n "$STATE_RG" -l "$LOCATION" \
  --tags project=backstage-foundry-talk managed_by=bootstrap -o none
az storage account create \
  -n "$STATE_SA" -g "$STATE_RG" -l "$LOCATION" \
  --sku Standard_LRS --kind StorageV2 \
  --min-tls-version TLS1_2 \
  --allow-blob-public-access false \
  --allow-shared-key-access false \
  -o none
az storage container create -n "$CONTAINER" --account-name "$STATE_SA" --auth-mode login -o none

# Versioning on: a corrupted state file is recoverable, and it costs nothing at this size.
az storage account blob-service-properties update \
  --account-name "$STATE_SA" -g "$STATE_RG" \
  --enable-versioning true --enable-delete-retention true --delete-retention-days 7 -o none

SA_ID="$(az storage account show -n "$STATE_SA" -g "$STATE_RG" --query id -o tsv)"

echo
echo "== 2/4  Service principal"
# A portal app registration has no service principal until something creates it.
if ! SP_OBJECT_ID="$(az ad sp show --id "$APP_ID" --query id -o tsv 2>/dev/null)"; then
  echo "No service principal for $APP_ID yet: creating it"
  SP_OBJECT_ID="$(az ad sp create --id "$APP_ID" --query id -o tsv)"
fi
echo "Object id: $SP_OBJECT_ID"

echo
echo "== 3/4  Permissions"
az role assignment create \
  --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
  --role "Storage Blob Data Contributor" --scope "$SA_ID" -o none 2>/dev/null \
  && echo "Storage Blob Data Contributor on $STATE_SA" \
  || echo "Storage Blob Data Contributor already there"

echo "Contributor is needed on the whole subscription: the pipeline creates and deletes the"
echo "resource group, so an assignment scoped to that group would die with it."
read -r -p "Grant Contributor on subscription $SUB_ID? [y/N] " answer
if [ "${answer:-n}" = "y" ]; then
  az role assignment create \
    --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
    --role Contributor --scope "/subscriptions/$SUB_ID" -o none 2>/dev/null \
    && echo "Contributor granted" || echo "Contributor already there"
else
  echo "Skipped. The pipeline will fail at the first create until this exists."
fi

echo
echo "== 4/4  Federated credential for $REPO (branch $BRANCH)"
# GitHub emits the subject with immutable numeric IDs, verified against a real token:
#   repo:Kerman-Sanjuan@57189534/backstage-foundry@1461193113:ref:refs/heads/main
# The classic repo:owner/repo form does NOT match any more, and the login fails with it.
command -v jq >/dev/null || { echo "jq is required to read the GitHub IDs" >&2; exit 1; }
OWNER="${REPO%%/*}"
NAME="${REPO##*/}"
OWNER_ID="$(curl -fsSL "https://api.github.com/users/${OWNER}" | jq -r .id)"
REPO_ID="$(curl -fsSL "https://api.github.com/repos/${REPO}" | jq -r .id)"
if [ -z "$OWNER_ID" ] || [ "$OWNER_ID" = "null" ] || [ -z "$REPO_ID" ] || [ "$REPO_ID" = "null" ]; then
  echo "Could not read the numeric IDs of $REPO from the GitHub API." >&2
  exit 1
fi

SUBJECT="repo:${OWNER}@${OWNER_ID}/${NAME}@${REPO_ID}:ref:refs/heads/${BRANCH}"
echo "subject: $SUBJECT"
# One subject per repository and branch. The app's other credentials are not touched.
if [ -n "$(az ad app federated-credential list --id "$APP_ID" --query "[?subject=='$SUBJECT'].name" -o tsv)" ]; then
  echo "Already federated: $SUBJECT"
else
  az ad app federated-credential create --id "$APP_ID" --parameters "{
    \"name\": \"github-$(echo "$REPO" | tr '/' '-')-$(echo "$BRANCH" | tr '/' '-')\",
    \"issuer\": \"https://token.actions.githubusercontent.com\",
    \"subject\": \"$SUBJECT\",
    \"audiences\": [\"api://AzureADTokenExchange\"],
    \"description\": \"GitHub Actions, $REPO, branch $BRANCH\"
  }" -o none
  echo "Created: $SUBJECT"
fi

echo
echo "== What the app can do right now"
az role assignment list --assignee "$SP_OBJECT_ID" --all \
  --query "[].{role:roleDefinitionName, scope:scope}" -o table || true

cat <<CONFIG

---------------------------------------------------------------
No secret to copy. Paste these into GitHub > Settings > Secrets and
variables > Actions > Variables. All six are identifiers, not secrets:

  AZURE_CLIENT_ID         $APP_ID
  AZURE_TENANT_ID         $TENANT_ID
  AZURE_SUBSCRIPTION_ID   $SUB_ID
  AZURE_TFSTATE_RG        $STATE_RG
  AZURE_TFSTATE_SA        $STATE_SA
  AZURE_TFSTATE_CONTAINER $CONTAINER

Optional: AZURE_MODEL_VERSION. Leave it empty and the pipeline reads the
version from the region on every run.

Then: Actions > demo azure > Run workflow > action: up
---------------------------------------------------------------
CONFIG
