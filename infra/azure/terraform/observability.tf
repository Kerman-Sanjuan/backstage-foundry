# The destination the AI Gateway Monitoring page reads.
#
# The gateway exports OTLP telemetry through a workspace telemetry exporter. Application
# Insights is the store the product portal queries. The connection string is a secret:
# keep it in sensitive_body so it is not printed in plans and is marked sensitive in state.

resource "azurerm_log_analytics_workspace" "platform" {
  name                = "log-${var.suffix}"
  location            = var.location
  resource_group_name = data.azurerm_resource_group.demo.name
  sku                 = "PerGB2018"
  retention_in_days   = 30

  tags = local.tags
}

resource "azurerm_application_insights" "platform" {
  name                = "appi-${var.suffix}"
  location            = var.location
  resource_group_name = data.azurerm_resource_group.demo.name
  workspace_id        = azurerm_log_analytics_workspace.platform.id
  application_type    = "web"
  retention_in_days   = 30

  tags = local.tags
}

resource "azapi_resource" "telemetry_exporter" {
  type      = "Microsoft.ApiManagement/aigateways/workspaces/telemetryExporters@2026-11-01"
  name      = "application-insights"
  parent_id = local.workspace_id

  body = {
    properties = {
      telemetryExporterType = "ApplicationInsights"
      applicationInsights = {
        resourceId = azurerm_application_insights.platform.id
      }
    }
  }

  # The connection string is the one value the exporter needs at creation and the only one
  # that should not appear in a plan. azapi merges this into body and marks it sensitive.
  sensitive_body = {
    properties = {
      applicationInsights = {
        connectionString = azurerm_application_insights.platform.connection_string
      }
    }
  }

  schema_validation_enabled = false
  depends_on                = [azurerm_application_insights.platform, azapi_resource.gateway]
}
