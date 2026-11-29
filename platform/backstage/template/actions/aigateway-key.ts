/**
 * aigateway:ensure-key
 *
 * Gives the new team its own counter in the gateway: one runtime API key for the
 * `Microsoft.ApiManagement/aigateways` resource. The policies in
 * platform/policies/ai-gateway-policies.json use `counterKey: ["identity"]`, so this key
 * IS the team's counter: tokens per minute, monthly cost and the attribution in
 * Monitoring are all read per key.
 *
 * Same rules as foundry:ensure-project:
 *  - Idempotent. The key name is derived from the project, and the call is a PUT, so
 *    re-running the template does not mint a second key.
 *  - Fails closed. No key, no repository: a team without a counter is a team that spends
 *    without attribution.
 *  - Never returns the key. The value is written to the platform's vault by whoever holds
 *    it and the action returns only the key name. The key is gateway-wide (it identifies
 *    the caller, it does not scope permissions), which is why it is treated as a secret and
 *    not as a config value.
 *
 * Not applied anywhere in this repository (no Azure subscription). The contract below is the
 * published one, not an inference:
 *
 *   PUT  .../aigateways/{gateway}/apiKeys/{name}          create or update
 *   GET  .../aigateways/{gateway}/apiKeys/{name}          read (never returns the value)
 *   POST .../aigateways/{gateway}/apiKeys/{name}/listSecrets   read the value
 *
 *   Microsoft.ApiManagement/aigateways/apiKeys, api-version 2026-11-01
 *   Azure/azure-rest-api-specs, .../AIGateway/stable/2026-11-01/openapi.json
 *
 * Never call listSecrets from this action: the value would end up in the scaffolder task
 * output, which is a log. The key is created, its name is returned, and a human or a job with
 * the right identity moves the value to the vault.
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
        `Counter ready for ${ctx.input.owner}. Tokens and cost are read per key in Monitoring.`,
      );
    },
  });
