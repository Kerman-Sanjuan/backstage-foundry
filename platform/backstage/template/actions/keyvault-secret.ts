/**
 * keyvault:ensure-secret
 *
 * Stores the team's gateway key in Key Vault. The template never returns the secret value:
 * it writes `aigateway-<project>` and returns only the secret URI. The team reads it with
 * its own identity (Key Vault Secrets User) and pastes it into the app, or the app reads it
 * with a managed identity in a later step.
 *
 * The identity that runs this action needs:
 *  - `Key Vault Secrets Officer` on the vault (setSecret).
 *  - `Microsoft.ApiManagement/aigateways/apiKeys/listSecrets/action` on the gateway.
 *
 * Fails closed: if the key cannot be read or the secret cannot be written, the template stops
 * before creating a repository. The key value is never logged and never returned.
 *
 * New dependency for the Backstage backend: `@azure/keyvault-secrets`.
 */

import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import { DefaultAzureCredential } from '@azure/identity';
import { SecretClient } from '@azure/keyvault-secrets';

type EnsureSecretInput = {
  project: string;
  owner: string;
  keyName: string;
};

const ARM = 'https://management.azure.com';
const API_VERSION = '2026-11-01';

const secretNameFor = (project: string) => `aigateway-${project}`.slice(0, 120);

export const createKeyVaultSecretAction = () =>
  createTemplateAction<EnsureSecretInput>({
    id: 'keyvault:ensure-secret',
    description: 'Stores the team gateway key in Key Vault and returns the secret URI',
    schema: {
      input: {
        type: 'object',
        required: ['project', 'owner', 'keyName'],
        properties: {
          project: { type: 'string' },
          owner: { type: 'string' },
          keyName: { type: 'string' },
        },
      },
      output: {
        type: 'object',
        properties: {
          secretName: { type: 'string' },
          secretUri: { type: 'string' },
        },
      },
    },
    async handler(ctx) {
      const subscription = process.env.AZURE_SUBSCRIPTION_ID;
      const resourceGroup = process.env.AIGW_RESOURCE_GROUP;
      const gateway = process.env.AIGW_NAME;
      const vaultUrl = process.env.KEYVAULT_URL;
      if (!subscription || !resourceGroup || !gateway || !vaultUrl) {
        throw new Error(
          'Key Vault action is not configured: AZURE_SUBSCRIPTION_ID, AIGW_RESOURCE_GROUP, ' +
            'AIGW_NAME and KEYVAULT_URL are required.',
        );
      }

      const credential = new DefaultAzureCredential();
      const token = await credential.getToken(`${ARM}/.default`);
      if (!token) throw new Error('Could not acquire an Azure token for the Key Vault action');

      const base =
        `${ARM}/subscriptions/${subscription}/resourceGroups/${resourceGroup}` +
        `/providers/Microsoft.ApiManagement/aigateways/${gateway}`;
      const headers = {
        Authorization: `Bearer ${token.token}`,
        'Content-Type': 'application/json',
      };

      ctx.logger.info(`Reading gateway key ${ctx.input.keyName} for ${ctx.input.owner}`);
      const key = await fetch(`${base}/apiKeys/${ctx.input.keyName}?api-version=${API_VERSION}`, {
        headers,
        method: 'GET',
      });
      if (!key.ok) {
        throw new Error(`Gateway key lookup failed: ${key.status} ${await key.text()}`);
      }
      const keyBody = (await key.json()) as { properties?: { expirationDate?: string } };
      const expires = keyBody.properties?.expirationDate;

      const secrets = await fetch(
        `${base}/apiKeys/${ctx.input.keyName}/listSecrets?api-version=${API_VERSION}`,
        { headers, method: 'POST', body: JSON.stringify({}) },
      );
      if (!secrets.ok) {
        throw new Error(`Gateway key value read failed: ${secrets.status} ${await secrets.text()}`);
      }
      const { primaryKey } = (await secrets.json()) as { primaryKey?: string };
      if (!primaryKey) {
        throw new Error(`Gateway key ${ctx.input.keyName} has no primaryKey`);
      }

      const secretName = secretNameFor(ctx.input.project);
      const client = new SecretClient(vaultUrl, credential);
      await client.setSecret(secretName, primaryKey, {
        expiresOn: expires ? new Date(expires) : undefined,
        contentType: 'text/plain',
        tags: {
          project: ctx.input.project,
          owner: ctx.input.owner,
          gateway,
          key: ctx.input.keyName,
          managed_by: 'backstage',
        },
      });

      const secretUri = `${vaultUrl.replace(/\/$/, '')}/secrets/${secretName}`;
      ctx.output('secretName', secretName);
      ctx.output('secretUri', secretUri);
      ctx.logger.info(`Secret ${secretName} written. The value stays in the vault.`);
    },
  });
