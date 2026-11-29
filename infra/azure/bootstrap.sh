#!/usr/bin/env bash
# One-time setup for the demo pipeline. Two ways to run it:
#
#   As a human, once (Owner on the resource group, allowed to edit app registrations):
#     ./infra/azure/bootstrap.sh --resource-group rg-ksm-acl-aigw-we-01 \
#         --app-id <APPLICATION_ID> --email you@example.com
#
#   From GitHub Actions, with the federated credential (see bootstrap workflow):
#     ./infra/azure/bootstrap.sh --oidc --resource-group rg-ksm-acl-aigw-we-01 \
#         --app-id <APPLICATION_ID> --email you@example.com
#
# The resource group is yours: you create it, Terraform does not touch its lifecycle. This
# script does the four things neither Terraform nor GitHub can do for themselves:
#   1. the state storage account, inside your group
#   2. the service principal of the app registration, if it does not exist yet
#   3. the permissions the pipeline needs
#   4. a federated credential for THIS repository, so no client secret is ever stored
#
# In --oidc mode steps 2 and 4 are skipped: the identity already exists (it is the one
# running the script) and it cannot read the directory to edit app registrations. Its own
# object id comes from the `oid` claim of its access token, so no Graph permission is needed.
#
# It never touches the other federated credentials of the app: event-driven-acl keeps
# working. Names follow that stack: sttfksmaclaigwwe01 for rg-ksm-acl-aigw-we-01.
set -euo pipefail

APP_ID=""
EMAIL=""
RG=""
REPO="Kerman-Sanjuan/backstage-foundry"
BRANCH="main"
CONTAINER="tfstate"
OIDC=0
ASSUME_YES=0

while [ $# -gt 0 ]; do
  case "$1" in
    --app-id)         APP_ID="$2"; shift 2 ;;
    --email)          EMAIL="$2"; shift 2 ;;
    --resource-group) RG="$2"; shift 2 ;;
    --repo)           REPO="$2"; shift 2 ;;
    --branch)         BRANCH="$2"; shift 2 ;;
    --oidc)           OIDC=1; shift ;;
    --yes)            ASSUME_YES=1; shift ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

if [ -z "$APP_ID" ] || [ -z "$EMAIL" ] || [ -z "$RG" ]; then
  echo "Usage: $0 --resource-group <rg> --app-id <APPLICATION_ID> --email <address>" >&2
  echo "          [--repo owner/repo] [--branch main] [--oidc] [--yes]" >&2
  exit 2
fi

# Storage account name from the group name, same rule that produced sttfksmacledawe01
# from rg-ksm-acl-eda-we-01: sttf + the name without rg- and without dashes (24 chars max).
STATE_SA="sttf$(echo "$RG" | sed 's/^rg-//; s/-//g')"

SUB_ID="$(az account show --query id -o tsv)"
TENANT_ID="$(az account show --query tenantId -o tsv)"
echo "Subscription: $SUB_ID ($(az account show --query name -o tsv))"
echo "Tenant:       $TENANT_ID"
echo "App:          $APP_ID"
echo "Mode:         $([ "$OIDC" = 1 ] && echo 'OIDC (GitHub Actions)' || echo 'human')"

echo
echo "== 1/5  Resource group $RG"
if [ "$(az group exists -n "$RG")" != "true" ]; then
  az group create -n "$RG" -l "${LOCATION:-westeurope}" -o none
  echo "Created $RG"
fi
LOCATION="$(az group show -n "$RG" --query location -o tsv)"
RG_ID="$(az group show -n "$RG" --query id -o tsv)"
echo "Location taken from the group: $LOCATION"

echo
echo "== 2/5  State storage account inside $RG"
echo "Storage account: $STATE_SA"
if [ "$(az storage account check-name -n "$STATE_SA" --query nameAvailable -o tsv 2>/dev/null)" = "false" ] \
   && az storage account show -n "$STATE_SA" -g "$RG" >/dev/null 2>&1; then
  echo "Already there"
else
  az storage account create \
    -n "$STATE_SA" -g "$RG" -l "$LOCATION" \
    --sku Standard_LRS --kind StorageV2 \
    --min-tls-version TLS1_2 \
    --allow-blob-public-access false \
    --allow-shared-key-access false \
    -o none
  echo "Created"
fi
SA_ID="$(az storage account show -n "$STATE_SA" -g "$RG" --query id -o tsv)"

echo
echo "== 3/5  Identity and permissions"
if [ "$OIDC" = 1 ]; then
  # The pipeline is already authenticated as the app. Its object id is the `oid` claim of
  # the ARM token; asking Graph (az ad sp show) would need Directory.Read, which it lacks.
  TOKEN="$(az account get-access-token --resource https://management.azure.com --query accessToken -o tsv)"
  SP_OBJECT_ID="$(python3 - "$TOKEN" <<'PY'
import base64, json, sys
payload = sys.argv[1].split('.')[1]
payload += '=' * (-len(payload) % 4)
print(json.loads(base64.urlsafe_b64decode(payload))['oid'])
PY
)"
  echo "Object id read from the token: $SP_OBJECT_ID"
else
  # A portal app registration has no service principal until something creates it.
  if ! SP_OBJECT_ID="$(az ad sp show --id "$APP_ID" --query id -o tsv 2>/dev/null)"; then
    echo "No service principal for $APP_ID yet: creating it"
    SP_OBJECT_ID="$(az ad sp create --id "$APP_ID" --query id -o tsv)"
  fi
  echo "Object id: $SP_OBJECT_ID"
fi

# The providers have to be registered once per subscription. Idempotent and free.
for ns in Microsoft.ApiManagement Microsoft.CognitiveServices; do
  state="$(az provider show -n "$ns" --query registrationState -o tsv 2>/dev/null || echo Unknown)"
  if [ "$state" != "Registered" ]; then
    echo "Registering $ns (was $state)"
    az provider register -n "$ns" --wait -o none
  else
    echo "$ns already registered"
  fi
done

# Data plane role on the state account. Owner is a control plane role: without this the
# container below cannot be created, and Terraform cannot read its own backend.
az role assignment create \
  --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
  --role "Storage Blob Data Contributor" --scope "$SA_ID" -o none 2>/dev/null \
  && echo "Storage Blob Data Contributor on $STATE_SA" \
  || echo "Storage Blob Data Contributor already there"

echo
echo "== 4/5  State container (waits for the role to propagate)"
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if az storage container create -n "$CONTAINER" --account-name "$STATE_SA" --auth-mode login -o none 2>/dev/null; then
    echo "Container $CONTAINER ready (attempt $attempt)"
    break
  fi
  if [ "$attempt" = 10 ]; then
    echo "The container is still refused after 3 minutes. The role assignment exists: re-run." >&2
    exit 1
  fi
  echo "  not yet allowed, retrying in 20s (attempt $attempt)"
  sleep 20
done

# Versioning on: a corrupted state file is recoverable, and it costs nothing at this size.
az storage account blob-service-properties update \
  --account-name "$STATE_SA" -g "$RG" \
  --enable-versioning true --enable-delete-retention true --delete-retention-days 7 -o none

echo
echo "== 5/5  What only a human can do"
echo "Owner on the resource group, not Contributor: the Terraform creates one role"
echo "assignment (the gateway's identity over the Foundry account), and Contributor cannot"
echo "assign roles. Scoped to $RG, nothing outside it."
if [ "$OIDC" = 1 ]; then
  echo "Skipped: the identity cannot grant roles to itself at this scope, and it cannot"
  echo "read the directory to edit app registrations. Both were done once, by hand:"
  echo "  - Owner on $RG for $APP_ID"
  echo "  - federated credential for $REPO, branch $BRANCH"
  echo "Check them in the portal: Access control (IAM) and Certificates and secrets."
else
  if [ "$ASSUME_YES" = 1 ]; then
    answer=y
  else
    read -r -p "Grant Owner on $RG to the app? [y/N] " answer
  fi
  if [ "${answer:-n}" = "y" ]; then
    az role assignment create \
      --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
      --role Owner --scope "$RG_ID" -o none 2>/dev/null \
      && echo "Owner granted on $RG" || echo "Owner already there"
  else
    echo "Skipped. The first apply will fail at the role assignment until this exists."
  fi

  echo
  echo "== Federated credential for $REPO (branch $BRANCH)"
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
fi

echo
echo "== What the app can do right now"
az role assignment list --assignee "$SP_OBJECT_ID" --all \
  --query "[].{role:roleDefinitionName, scope:scope}" -o table || true

cat <<CONFIG

---------------------------------------------------------------
No secret to copy. Paste these into GitHub > Settings > Secrets and
variables > Actions > Variables. All of them are identifiers, not secrets:

  AZURE_CLIENT_ID         $APP_ID
  AZURE_TENANT_ID         $TENANT_ID
  AZURE_SUBSCRIPTION_ID   $SUB_ID
  AZURE_TFSTATE_SA        $STATE_SA
  AZURE_TFSTATE_CONTAINER $CONTAINER

The resource group is an input of the workflow, not a variable: $RG

Optional: AZURE_MODEL_VERSION. Leave it empty and the pipeline reads the
version from the region on every run.

Then: Actions > demo azure > Run workflow > action: up
---------------------------------------------------------------
CONFIG
