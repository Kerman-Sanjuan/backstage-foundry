/**
 * aigateway:ensure-key
 *
 * Gives the new team its own counter in the gateway: one runtime API key for the
 * `Microsoft.ApiManagement/aigateways` resource. The policies in
 * platform/policies/ai-gateway-policies.json use `counterKey: ["identity"]`, so this key
 * IS the team's counter: tokens per minute and monthly cost are enforced per key, and the
 * telemetry carries the key name.
 *
 * Same rules as foundry:ensure-project:
 *  - Idempotent. The key name is derived from the project, and the call is a PUT, so
 *    re-running the template does not mint a second key.
 *  - Fails closed. No key, no repository: a team without a counter is a team that spends
 *    without attribution.
 *  - Never returns the key. The next step, `keyvault:ensure-secret`, reads it and writes it
 *    to Key Vault; this action returns only the key name. The key is gateway-wide (it
 *    identifies the caller, it does not scope permissions), which is why it is treated as a
 *    secret and not as a config value.
 *
 * Not applied anywhere in this repository (no Azure subscription). The documented surface
 * for this operation is the CLI extension, in preview:
 *
 *   az aigateway api-key create -g <rg> --gateway-name <gw> -n <key>
 *   az aigateway api-key update -n <key> --expiration-date <ISO8601>
 *   az aigateway api-key list-secrets -n <key> --query primaryKey
 *
 * The request below follows the resource-provider contract of the same API version as the
 * resource (2026-11-01). Before trusting it: create one key with the CLI, read the resource
 * back with `az rest --url .../apiKeys?api-version=2026-11-01` and compare the shape. If the
 * provider exposes a different sub-resource name, this is the one line that changes.
 */

import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import { DefaultAzureCredential } from '@azure/identity';

type EnsureKeyInput = {
  project: string;
  owner: string;
};

const ARM = 'https://management.azure.com';
const API_VERSION = '2026-11-01';

/** 90 days by default: long enough for a team, short enough that a forgotten key dies. */
const keyTtlDays = () => Number(process.env.AIGW_KEY_TTL_DAYS ?? 90);

export const createAiGatewayKeyAction = () =>
  createTemplateAction<EnsureKeyInput>({
    id: 'aigateway:ensure-key',
    description: 'Creates the team runtime key in the Azure AI Gateway, idempotently',
    schema: {
      input: {
        type: 'object',
        required: ['project', 'owner'],
        properties: {
          project: { type: 'string' },
          owner: { type: 'string' },
        },
      },
      output: {
        type: 'object',
        properties: {
          keyName: { type: 'string' },
        },
      },
    },
    async handler(ctx) {
      const subscription = process.env.AZURE_SUBSCRIPTION_ID;
      const resourceGroup = process.env.AIGW_RESOURCE_GROUP;
      const gateway = process.env.AIGW_NAME;

      if (!subscription || !resourceGroup || !gateway) {
        throw new Error(
          'Gateway action is not configured: AZURE_SUBSCRIPTION_ID, AIGW_RESOURCE_GROUP and ' +
            'AIGW_NAME are required.',
        );
      }

      const credential = new DefaultAzureCredential();
      const token = await credential.getToken(`${ARM}/.default`);
      if (!token) throw new Error('Could not acquire an Azure token for the gateway action');

      const headers = {
        Authorization: `Bearer ${token.token}`,
        'Content-Type': 'application/json',
      };

      const keyName = ctx.input.project.slice(0, 40);
      const base =
        `${ARM}/subscriptions/${subscription}/resourceGroups/${resourceGroup}` +
        `/providers/Microsoft.ApiManagement/aigateways/${gateway}`;
      const url = `${base}/apiKeys/${keyName}?api-version=${API_VERSION}`;

      ctx.logger.info(`Ensuring runtime key ${keyName} in gateway ${gateway}`);
      const existing = await fetch(url, { headers, method: 'GET' });

      if (existing.status === 404) {
        const expires = new Date(Date.now() + keyTtlDays() * 86_400_000).toISOString();
        const created = await fetch(url, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            properties: {
              displayName: keyName,
              description: `${ctx.input.owner} · created by the platform template`,
              expirationDate: expires,
            },
          }),
        });
        if (!created.ok) {
          throw new Error(`Gateway key creation failed: ${created.status} ${await created.text()}`);
        }
        ctx.logger.info(`Key ${keyName} created, expires ${expires}. Value goes to the vault.`);
      } else if (!existing.ok) {
        throw new Error(`Gateway key lookup failed: ${existing.status} ${await existing.text()}`);
      }

      ctx.output('keyName', keyName);
      ctx.logger.info(
        `Counter ready for ${ctx.input.owner}. The key value is in Key Vault as aigateway-${ctx.input.project}.`,
      );
    },
  });
