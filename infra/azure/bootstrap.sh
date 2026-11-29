#!/usr/bin/env bash
# One-time setup for the demo pipeline. Run it once per subscription, signed in as a human
# (Owner or Contributor + User Access Administrator).
#
#   ./infra/azure/bootstrap.sh --suffix k3rman --sp-client-id <APP_ID> --email you@example.com
#
# It creates the two things Terraform cannot create for itself:
#   1. the state backend (a storage account outside the resource group that gets destroyed)
#   2. the permissions the service principal needs to run the pipeline
#
# It never creates the service principal and never handles its secret. Do that in the portal:
# App registrations > New registration > Certificates & secrets > New client secret.
# The secret goes into the GitHub secret AZURE_CLIENT_SECRET, never into a file and never
# into a chat.
set -euo pipefail

SUFFIX=""
SP_CLIENT_ID=""
EMAIL=""
LOCATION="westeurope"

while [ $# -gt 0 ]; do
  case "$1" in
    --suffix)       SUFFIX="$2"; shift 2 ;;
    --sp-client-id) SP_CLIENT_ID="$2"; shift 2 ;;
    --email)        EMAIL="$2"; shift 2 ;;
    --location)     LOCATION="$2"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done

if [ -z "$SUFFIX" ] || [ -z "$SP_CLIENT_ID" ] || [ -z "$EMAIL" ]; then
  echo "Usage: $0 --suffix <name> --sp-client-id <APP_ID> --email <address>" >&2
  exit 2
fi

STATE_RG="rg-aigw-tfstate-${SUFFIX}"
# Storage names are globally unique, lowercase, no dashes: suffix + a short random tail.
STATE_SA="sttfstate${SUFFIX}$(head -c 6 /dev/urandom | base64 | tr -dc 'a-z0-9' | head -c 6)"
CONTAINER="tfstate"

SUB_ID="$(az account show --query id -o tsv)"
TENANT_ID="$(az account show --query tenantId -o tsv)"
echo "Subscription: $SUB_ID ($(az account show --query name -o tsv))"
echo "Tenant:       $TENANT_ID"

echo
echo "== 1/4  State resource group and storage account"
az group create -n "$STATE_RG" -l "$LOCATION" -o none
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
# A portal app registration has no service principal until something creates it.
if ! SP_OBJECT_ID="$(az ad sp show --id "$SP_CLIENT_ID" --query id -o tsv 2>/dev/null)"; then
  echo "No service principal for $SP_CLIENT_ID yet: creating it"
  SP_OBJECT_ID="$(az ad sp create --id "$SP_CLIENT_ID" --query id -o tsv)"
fi

echo
echo "== 2/4  Terraform state access for the service principal"
az role assignment create \
  --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
  --role "Storage Blob Data Contributor" --scope "$SA_ID" -o none || true

echo
echo "== 3/4  Contributor for the service principal"
echo "Scope: the whole subscription. It is wide on purpose: the pipeline creates and"
echo "deletes the resource group, so an assignment scoped to the group would die with it."
read -r -p "Grant Contributor on subscription $SUB_ID? [y/N] " answer
if [ "${answer:-n}" = "y" ]; then
  az role assignment create \
    --assignee-object-id "$SP_OBJECT_ID" --assignee-principal-type ServicePrincipal \
    --role Contributor --scope "/subscriptions/$SUB_ID" -o none || true
else
  echo "Skipped. The pipeline will fail at the first create until this exists."
fi

echo
echo "== 4/4  Budget on the state resource group (the demo group has its own, from Terraform)"
az consumption budget create \
  --budget-name "budget-tfstate-${SUFFIX}" \
  --amount 1 \
  --category cost \
  --time-grain Monthly \
  --start-date "$(date -u +%Y-%m-01T00:00:00Z)" \
  --end-date "$(date -u -d '+2 years' +%Y-%m-01T00:00:00Z)" \
  --resource-group "$STATE_RG" \
  --notifications "{\"actual_GreaterThan_80_Percent\":{\"enabled\":true,\"operator\":\"GreaterThan\",\"threshold\":80,\"contactEmails\":[\"$EMAIL\"]}}" \
  -o none || echo "Budget not created (the CLI flag names change); it is optional."

cat <<CONFIG

---------------------------------------------------------------
Paste these into GitHub > Settings > Secrets and variables > Actions

Variables (not secret):
  AZURE_CLIENT_ID        $SP_CLIENT_ID
  AZURE_TENANT_ID        $TENANT_ID
  AZURE_SUBSCRIPTION_ID  $SUB_ID
  AZURE_TFSTATE_RG       $STATE_RG
  AZURE_TFSTATE_SA       $STATE_SA
  AZURE_TFSTATE_CONTAINER $CONTAINER
  AZURE_MODEL_VERSION    optional: leave it empty and the pipeline reads the version
                         from the region on every run

Secret:
  AZURE_CLIENT_SECRET    the value from Certificates & secrets (never in a file)

Then: Actions > demo azure > Run workflow > action: up
---------------------------------------------------------------
CONFIG
