# The gateway and everything under it, through azapi against the published contract.
# Schema validation is off on purpose: azapi ships a snapshot of the ARM schemas, and this
# resource type is newer than that snapshot. The bodies below are copied from the official
# examples of api-version 2026-11-01, not written from memory.

locals {
  gateway_id   = azapi_resource.gateway.id
  workspace_id = "${local.gateway_id}/workspaces/default"
  provider_id  = "${local.workspace_id}/modelProviders/foundry"
  model_id     = "${local.provider_id}/models/${var.model_name}"
  foundry_url  = trimsuffix(azurerm_cognitive_account.foundry.endpoint, "/")
}

resource "azapi_resource" "gateway" {
  type = "Microsoft.ApiManagement/aigateways@2026-11-01"
  # `gw-` and not `aigw-`: the suffix already says aigw, and aigw-ksm-aigw-we-01 stutters.
  # Same shape as every other name in the stack: <type>-<initials>-<topic>-<region>-<nn>.
  name      = "gw-${var.suffix}"
  parent_id = data.azurerm_resource_group.demo.id
  location  = var.location
  tags      = local.tags

  # SystemAssigned is what lets the gateway call Foundry with its own identity.
  identity {
    type = "SystemAssigned"
  }

  body = {
    sku = {
      name = "Standard"
    }
    properties = {
      publicNetworkAccess = "Enabled"
    }
  }

  schema_validation_enabled = false

  # The frontend hostname only exists after the create, and it is read from the response.
  response_export_values = ["properties.frontend.defaultHostname"]
}

# The workspace is created with the gateway and it is always called `default`.
# Its policies are counters that aggregate across the workspace: that is what
# `scope = workspace` means in the body. They cannot be a Terraform resource here:
# `/workspaces/default` supports GET and PATCH only, so azapi (which creates with PUT)
# gets a 405. The list lives in a local, is published as an output, and the pipeline
# PATCHes it after the apply. One source of the numbers, one place that writes them.
locals {
  # `period` is validated per policy type, and the two rules are not the same:
  #   costLimit        -> hour, day, week, month, year
  #   requestRateLimit -> minute, hour, day, or a time-only ISO 8601 duration
  # So a billing month is "month" for money and PT720H (30 days) for requests.
  workspace_policies = [
    {
      type       = "tokenLimit"
      scope      = "workspace"
      count      = var.token_limit_per_caller
      period     = "minute"
      counterKey = ["identity"]
    },
    {
      type       = "costLimit"
      scope      = "workspace"
      id         = "team-monthly-spend"
      amount     = var.cost_limit_per_caller_usd
      period     = "month"
      counterKey = ["identity"]
    },
    {
      # A request limit is a rate, not a quota: its renewal window cannot exceed 300
      # seconds ('renewal-period should be equals to or greater than 1 and equals to or less
      # than 300'), so it can only guard against hammering. The monthly guarantee is the
      # shared costLimit below, which is money per month and does fit.
      type       = "requestRateLimit"
      scope      = "workspace"
      count      = var.requests_per_minute_per_caller
      period     = "minute"
      counterKey = ["identity"]
    },
    {
      type       = "costLimit"
      scope      = "workspace"
      id         = "gateway-monthly-spend"
      amount     = var.shared_cost_ceiling_usd
      period     = "month"
      counterKey = []
    },
  ]
}

# Foundry as a model provider. `modelProviderType: Foundry` plus the account resource id is
# the whole registration; the managed identity in `authentication` is the same one the role
# assignment grants `Cognitive Services User`.
resource "azapi_resource" "model_provider" {
  type      = "Microsoft.ApiManagement/aigateways/workspaces/modelProviders@2026-11-01"
  name      = "foundry"
  parent_id = local.workspace_id

  body = {
    properties = {
      modelProviderType = "Foundry"
      displayName       = "Foundry ${var.suffix}"
      foundry = {
        endpoint = {
          url = local.foundry_url
        }
        resourceIds = [azurerm_cognitive_account.foundry.id]
      }
      authentication = {
        managedIdentity = {
          resource = "https://cognitiveservices.azure.com"
        }
      }
    }
  }

  schema_validation_enabled = false

  depends_on = [azapi_resource.gateway]
}

# The model the gateway publishes. `deployment.resourceId` points at the Foundry deployment,
# `modelName` is what the client sends.
resource "azapi_resource" "model" {
  type      = "Microsoft.ApiManagement/aigateways/workspaces/modelProviders/models@2026-11-01"
  name      = var.model_name
  parent_id = local.provider_id

  body = {
    properties = {
      displayName = var.model_name
      description = "Demo model, capacity 1k TPM"
      deployment = {
        resourceId   = azurerm_cognitive_deployment.chat.id
        modelName    = var.model_name
        modelVersion = var.model_version
      }
      # Either `endpoints` or `supportedEndpoints`, not both: the service only allows the
      # pair when supportedEndpoints repeats endpoints[].path. The canonical identifiers are
      # v1/chat/completions, v1/responses, v1/messages and v1/embeddings; without a mapping
      # the gateway has a URL but no route and answers 404 Resource not found.
      endpoints = [
        {
          api  = "v1/chat/completions"
          path = "/openai/v1/chat/completions"
        },
      ]
    }
  }

  schema_validation_enabled = false

  depends_on = [azapi_resource.model_provider]
}

# A stable name in front of the model. The application changes nothing when the backend
# model changes; this is the promise the alias keeps.
resource "azapi_resource" "alias" {
  type      = "Microsoft.ApiManagement/aigateways/workspaces/aliases@2026-11-01"
  name      = "chat"
  parent_id = local.workspace_id

  body = {
    properties = {
      aliasName   = "chat"
      description = "Stable name served by the gateway"
      backendModels = [
        {
          resourceId = local.model_id
          priority   = 0
          weight     = 1
        },
      ]
      selectionOrder = ["priority"]
    }
  }

  schema_validation_enabled = false

  # The URL the application calls is published by the service, not built by hand: the host
  # carries a generated suffix and the path comes from the model's endpoint mapping.
  response_export_values = ["properties.gatewayEndpoints", "properties.supportedEndpoints"]

  depends_on = [azapi_resource.model]
}

# One key per team. The key is the counter: token limit, cost limit and the attribution in
# Monitoring are all keyed on it. Values are never returned to Terraform, so they never
# reach the state file; read one with:
#   az rest --method post --url ".../apiKeys/<name>/listSecrets?api-version=2026-11-01"
resource "azapi_resource" "api_key" {
  for_each = toset(var.teams)

  type      = "Microsoft.ApiManagement/aigateways/apiKeys@2026-11-01"
  name      = each.value
  parent_id = local.gateway_id

  body = {
    properties = {
      displayName    = each.value
      expirationDate = var.key_expiration
    }
  }

  schema_validation_enabled = false

  depends_on = [azapi_resource.alias]

  lifecycle {
    # The key values are secrets the API generates and never returns; re-reading the
    # resource must not look like a change.
    ignore_changes = [body]
  }
}
