# Key Vault: where the template leaves the team's gateway key.
#
# The template does not return the key value. It writes it here as
# `aigateway-<project>`, and the team reads that secret with its own identity.
# The platform identity that runs the template needs `Key Vault Secrets Officer`;
# the team group that opens the portal needs `Key Vault Secrets User`.

data "azurerm_client_config" "current" {}

resource "azurerm_key_vault" "platform" {
  name                       = "kv-${var.suffix}"
  location                   = var.location
  resource_group_name        = data.azurerm_resource_group.demo.name
  tenant_id                  = data.azurerm_client_config.current.tenant_id
  sku_name                   = "standard"
  rbac_authorization_enabled = true
  soft_delete_retention_days = 7
  # The demo is disposable; production should turn this on.
  purge_protection_enabled = false

  tags = local.tags
}

resource "azurerm_role_assignment" "keyvault_writer" {
  for_each = toset(var.keyvault_writer_principal_ids)

  scope                = azurerm_key_vault.platform.id
  role_definition_name = "Key Vault Secrets Officer"
  principal_id         = each.value
}

resource "azurerm_role_assignment" "keyvault_reader" {
  for_each = toset(var.keyvault_reader_principal_ids)

  scope                = azurerm_key_vault.platform.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = each.value
}
