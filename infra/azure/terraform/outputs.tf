output "resource_group" {
  description = "The resource group you created. `destroy` empties it but does not delete it."
  value       = data.azurerm_resource_group.demo.name
}

output "gateway_hostname" {
  description = "Frontend hostname of the AI Gateway, read from the resource."
  value       = try(azapi_resource.gateway.output.properties.frontend.defaultHostname, null)
}

output "foundry_endpoint" {
  description = "Foundry account endpoint. With local_auth_enabled = false, a key against it is not enough: only the gateway identity can call it."
  value       = azurerm_cognitive_account.foundry.endpoint
}

output "model" {
  description = "Model published behind the alias."
  value       = "${var.model_name} ${var.model_version}, capacity ${var.model_capacity}k TPM"
}

output "alias_url" {
  description = "What the application calls. It does not change when the backend model changes."
  value       = try(azapi_resource.alias.output.properties.gatewayEndpoints[0].url, null)
}

output "api_keys" {
  description = "Key names, never values. Read a value with az rest on .../apiKeys/<name>/listSecrets."
  value       = [for k in azapi_resource.api_key : k.name]
}

output "key_expiration" {
  description = "When the team keys stop working on their own."
  value       = var.key_expiration
}

# The workspace only accepts PATCH (no PUT), so these cannot be a Terraform resource.
# The pipeline reads this output and sends it as the patch body after the apply.
output "workspace_policies_body" {
  description = "PATCH body for /workspaces/default: the counters the gateway enforces."
  value       = jsonencode({ properties = { policies = local.workspace_policies } })
}

output "gateway_id" {
  description = "The gateway itself, the parent of the keys."
  value       = local.gateway_id
}

output "workspace_id" {
  description = "The workspace that carries the policies."
  value       = local.workspace_id
}

output "limits" {
  description = "The contract in numbers, as the deck prints it."
  value = {
    tokens_per_minute_per_caller   = var.token_limit_per_caller
    cost_per_caller_usd_month      = var.cost_limit_per_caller_usd
    requests_per_minute_per_caller = var.requests_per_minute_per_caller
    cost_shared_usd_month          = var.shared_cost_ceiling_usd
  }
}

output "keyvault_name" {
  description = "Key Vault where the template leaves aigateway-<project>."
  value       = azurerm_key_vault.platform.name
}

output "keyvault_url" {
  description = "Value for the Backstage backend KEYVAULT_URL environment variable."
  value       = azurerm_key_vault.platform.vault_uri
}

output "app_insights_name" {
  description = "Application Insights connected to the gateway Monitoring page."
  value       = azurerm_application_insights.platform.name
}

output "app_insights_id" {
  description = "Application Insights resource ID."
  value       = azurerm_application_insights.platform.id
}

output "log_analytics_name" {
  description = "Log Analytics workspace behind Application Insights."
  value       = azurerm_log_analytics_workspace.platform.name
}
