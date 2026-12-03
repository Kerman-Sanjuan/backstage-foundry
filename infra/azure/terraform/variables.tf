variable "resource_group_name" {
  description = "Existing resource group, created by hand like in event-driven-acl. This configuration does not create it and does not delete it: `destroy` empties it. Same naming: rg-<initials>-<chapter>-<topic>-<region>-<nn>."
  type        = string
  default     = "rg-ksm-acl-aigw-we-01"
}

variable "suffix" {
  description = "Suffix for every resource inside the group. Same shape as ksm-eda-we-01 in event-driven-acl: <initials>-<topic>-<region>-<nn>."
  type        = string
  default     = "ksm-aigw-we-01"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,34}[a-z0-9]$", var.suffix))
    error_message = "Lowercase letters, digits and hyphens, 4-36 characters, starting with a letter and not ending in a hyphen."
  }
}

variable "location" {
  description = "Region for the resource group, Foundry and the gateway. The AI Gateway is GA in westeurope and francecentral; there is no Spain Central."
  type        = string
  default     = "westeurope"
}

variable "alert_email" {
  description = <<-EOT
    Address that gets the budget warning. The budget warns; it does not stop anything.
    Empty means no budget at all, which is what let a `destroy` run without an email: a
    destroy still validates the configuration, and an empty contact fails the budget.
  EOT
  type        = string
  default     = ""
}

variable "model_name" {
  description = "Model deployed in Foundry. It is also the name the gateway publishes."
  type        = string
  default     = "gpt-4o-mini"
}

variable "model_version" {
  description = <<-EOT
    Model version available in var.location. It cannot be hardcoded: versions are per
    region and per month. The pipeline resolves it when the repository variable is empty.
      az cognitiveservices model list -l westeurope \
        --query "[?model.name=='gpt-4o-mini'].model.version" -o tsv
  EOT
  type        = string
  # A destroy still evaluates the configuration, and the resolver only runs for `up`.
  default = "2024-07-18"

  validation {
    condition     = can(regex("^[0-9]{4}-[0-9]{2}-[0-9]{2}", var.model_version))
    error_message = "Needs a version such as 2024-07-18. Run the az cognitiveservices model list command in the description."
  }
}

variable "model_sku" {
  description = <<-EOT
    SKU of the deployment. `Standard` is regional and not offered for every model in every
    region; `GlobalStandard` usually is. The pipeline resolves a pair that actually exists
    (infra/azure/resolve-model.py) instead of hardcoding one.
  EOT
  type        = string
  default     = "GlobalStandard"

  validation {
    condition     = contains(["Standard", "DataZoneStandard", "GlobalStandard", "GlobalBatch"], var.model_sku)
    error_message = "One of: Standard, DataZoneStandard, GlobalStandard, GlobalBatch."
  }
}

variable "model_capacity" {
  description = "Deployment capacity in thousands of tokens per minute. 1 is the floor of Foundry and all a demo needs."
  type        = number
  default     = 1
}

variable "key_expiration" {
  description = "Expiry for every team key. A forgotten key stops working on its own. The pipeline resolves it from ttl_days."
  type        = string
  default     = "2026-12-10T23:00:00Z"
}

# --- the contract, in numbers -------------------------------------------------
# These are the same values the deck prints. The deck reads them from
# platform/policies/ai-gateway-policies.json; change one, change the other.

variable "token_limit_per_caller" {
  description = "Tokens per minute per caller (counterKey: identity)."
  type        = number
  default     = 20000
}

variable "cost_limit_per_caller_usd" {
  description = "Estimated spend per caller per month, in US dollars. An estimate: admitted or concurrent requests can overshoot it."
  type        = number
  default     = 25
}

variable "requests_per_minute_per_caller" {
  description = "Requests per minute per caller. A request limit is a rate and its window cannot exceed 300 seconds, so it cannot express a monthly quota: it guards against hammering, not against spending. The monthly guarantee is the shared cost ceiling."
  type        = number
  default     = 120
}

variable "shared_cost_ceiling_usd" {
  description = "Estimated spend per month for the whole gateway, shared counter. Sits under the free tier on purpose."
  type        = number
  default     = 5
}

variable "budget_amount" {
  description = "Azure budget on the resource group, in the billing currency. The budget emails, it does not cut."
  type        = number
  default     = 10
}

variable "teams" {
  description = "One runtime API key per team. The key is the counter."
  type        = list(string)
  default     = ["team-a", "team-b"]
}

variable "keyvault_writer_principal_ids" {
  description = "Object IDs that may write secrets. The Backstage identity that runs keyvault:ensure-secret needs Key Vault Secrets Officer."
  type        = list(string)
  default     = []
}

variable "keyvault_reader_principal_ids" {
  description = "Object IDs that may read secrets: the team group that opens the portal and pastes the key. Key Vault Secrets User."
  type        = list(string)
  default     = []
}
