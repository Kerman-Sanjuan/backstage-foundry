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

output "limits" {
  description = "The contract in numbers, as the deck prints it."
  value = {
    tokens_per_minute_per_caller = var.token_limit_per_caller
    cost_per_caller_usd_month    = var.cost_limit_per_caller_usd
    requests_per_month_shared    = var.shared_request_ceiling
    cost_shared_usd_month        = var.shared_cost_ceiling_usd
  }
}
