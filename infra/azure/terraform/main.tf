# The resource group already exists, like in event-driven-acl. Terraform does not create it and
# does not delete it: `destroy` takes the resources out and leaves the group behind.
data "azurerm_resource_group" "demo" {
  name = var.resource_group_name
}

# Tags used to hang off the group. Now the group is not Terraform's, so every resource carries
# its own.
locals {
  tags = {
    project     = "aigw-azure-talk"
    environment = "demo"
    expires     = var.key_expiration
    managed_by  = "terraform"
  }
}

# Foundry: the resource is the governance boundary (network, keys, deployments).
# `local_auth_enabled = false` is the part the talk claims: a key to the model endpoint is
# not enough to skip the gateway. The gateway reaches the model with its own identity.
resource "azurerm_cognitive_account" "foundry" {
  name = "aifnd-${var.suffix}"
  # var.location, not the group location: a resource group only carries a location as
  # metadata, and this one is in spaincentral while the gateway and the models are not.
  location                      = var.location
  resource_group_name           = data.azurerm_resource_group.demo.name
  kind                          = "AIServices"
  sku_name                      = "S0"
  custom_subdomain_name         = "aifnd-${var.suffix}"
  local_auth_enabled            = false
  public_network_access_enabled = true
  # Without this, creating a project inside the account fails with "Project can only
  # created under AIServices Kind account with allowProjectManagement set to true". It is
  # what the portal's foundry:ensure-project action needs, and what turns the account into
  # a boundary that can hold projects.
  project_management_enabled = true

  identity {
    type = "SystemAssigned"
  }

  tags = local.tags
}

# Azure refuses to delete an account that still holds projects, and the projects are not
# Terraform's: the portal's form creates them at demo time. This resource exists only to run
# before the account disappears. It depends on the account, so destroy tears it down first
# and its provisioner empties the account while it can.
resource "terraform_data" "empty_account" {
  depends_on = [azurerm_cognitive_account.foundry]

  triggers_replace = {
    account_id = azurerm_cognitive_account.foundry.id
  }

  provisioner "local-exec" {
    when    = destroy
    command = <<-EOT
      set -u
      base="${self.triggers_replace.account_id}/projects"
      list=$(az rest --method get --url "$base?api-version=2025-04-01-preview" --query "value[].name" -o tsv)
      for id in $list; do
        name=$(basename "$id")
        echo "deleting project $name"
        az rest --method delete --url "$base/$name?api-version=2025-04-01-preview" -o none
        for _ in $(seq 1 30); do
          if ! az rest --method get --url "$base/$name?api-version=2025-04-01-preview" -o none 2>/dev/null; then
            break
          fi
          sleep 5
        done
      done
    EOT
  }
}

# One small deployment: the lowest capacity Foundry allows. It caps the damage per minute
# on its own, before any gateway policy runs.
resource "azurerm_cognitive_deployment" "chat" {
  name                 = var.model_name
  cognitive_account_id = azurerm_cognitive_account.foundry.id

  model {
    format  = "OpenAI"
    name    = var.model_name
    version = var.model_version
  }

  # The SKU is not decoration: `Standard` (regional) is not offered for every model in
  # every region, and asking for the wrong one fails the apply with InvalidResourceProperties.
  sku {
    name     = var.model_sku
    capacity = var.model_capacity
  }
}

# The gateway calls the model as itself, never as the caller. This is the assignment that
# makes that true; without it the gateway answers 401 and nobody knows why.
resource "azurerm_role_assignment" "gateway_calls_foundry" {
  scope                = azurerm_cognitive_account.foundry.id
  role_definition_name = "Cognitive Services User"
  principal_id         = azapi_resource.gateway.identity[0].principal_id
}

# A budget warns. It does not stop anything: on pay-as-you-go the hard stop is `destroy`.
resource "azurerm_consumption_budget_resource_group" "demo" {
  # No address, no budget. A destroy validates the whole configuration, so a required email
  # would make teardown depend on a value only `up` needs.
  count = var.alert_email == "" ? 0 : 1

  name              = "budget-aigw-demo-${var.suffix}"
  resource_group_id = data.azurerm_resource_group.demo.id
  amount            = var.budget_amount

  time_period {
    start_date = formatdate("YYYY-MM-01'T'00:00:00Z", timestamp())
  }

  notification {
    enabled        = true
    operator       = "GreaterThan"
    threshold      = 50
    contact_emails = [var.alert_email]
  }

  notification {
    enabled        = true
    operator       = "GreaterThan"
    threshold      = 100
    contact_emails = [var.alert_email]
  }

  lifecycle {
    # The start date has to be the first of the current month; it moves on its own.
    ignore_changes = [time_period]
  }
}
