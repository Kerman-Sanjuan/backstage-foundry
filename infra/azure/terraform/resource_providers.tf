# A subscription that has never used API Management or Foundry fails at the first apply with
# "The subscription is not registered to use namespace ...". Registering is idempotent and
# free, so it belongs in the code instead of in a memory of what to run first.
resource "azurerm_resource_provider_registration" "apimanagement" {
  name = "Microsoft.ApiManagement"
}

resource "azurerm_resource_provider_registration" "cognitiveservices" {
  name = "Microsoft.CognitiveServices"
}
