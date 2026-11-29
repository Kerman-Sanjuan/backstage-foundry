terraform {
  required_version = ">= 1.9"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
    # The AI Gateway resource type is newer than the azurerm provider's coverage, so the
    # gateway, its workspace policies, the model provider, the models, the alias and the
    # API keys go through azapi against the published contract:
    # Microsoft.ApiManagement/aigateways, api-version 2026-11-01.
    # https://github.com/Azure/azure-rest-api-specs/tree/main/specification/apimanagement/
    #   resource-manager/Microsoft.ApiManagement/AIGateway/stable/2026-11-01
    azapi = {
      source  = "azure/azapi"
      version = "~> 2.0"
    }
  }

  # Configured by the pipeline with -backend-config. One state file per demo suffix, in a
  # storage account that lives outside the resource group being destroyed.
  backend "azurerm" {}
}

provider "azurerm" {
  features {}
  # The pipeline sets ARM_CLIENT_ID / ARM_TENANT_ID / ARM_SUBSCRIPTION_ID and
  # ARM_USE_OIDC=true, plus the runner's own token; there is no client secret. Locally,
  # an `az login` session is enough.
}

provider "azapi" {}
