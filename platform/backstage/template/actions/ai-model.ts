/*
 * ai:publish-model
 *
 * The second form. A project consumes capacity; it never creates it. Capacity is published
 * once, with a name, a version and a ceiling, and then any number of projects point at it.
 *
 * One action and three writes, because they are one decision:
 *
 *   1. the deployment in Foundry  — the ceiling everybody shares
 *   2. the model in the gateway   — the alias, its provider and its routes
 *   3. the alias                  — the stable name the projects call
 *
 * Contracts checked against a live gateway and a live account (2026-12-03), not against the
 * docs, which do not describe them:
 *
 *   - `.../workspaces/default/modelProviders` returns exactly one provider of
 *     `modelProviderType: Foundry` on this platform. Its `name` is the segment the model
 *     hangs from, so the resourceId is built from the response, never hardcoded.
 *   - A provider model needs `providerKind`, `deployment.{resourceId,modelName,modelVersion}`
 *     and `endpoints[]`. `supportedEndpoints` is derived by the service; sending both fails
 *     unless they repeat each other, so only `endpoints` is sent.
 *   - Without `endpoints` the alias publishes a URL that answers 404 for ever: the gateway
 *     has an address but no route.
 *   - `backendModels[].resourceId` points at the provider's model, not at the deployment.
 *   - The URL is read back from `properties.gatewayEndpoints[0].url`. The host is generated
 *     per deployment, so building it from strings guarantees a 404.
 *
 *  - Idempotent: every write is a GET first, and the same input is a no-op the second time.
 *  - Fails closed, and says why: a different model or version on an existing deployment is
 *    not something the provider does in place.
 *  - Never returns a key. A key identifies the caller, not the endpoint: the projects get
 *    theirs from the other form.
 */

import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import { armBase, armHeaders, armConfigured } from './azure';

const API = process.env.FOUNDRY_API_VERSION ?? '2025-04-01-preview';
const GW_API = process.env.AIGW_API_VERSION ?? '2026-11-01';

/** The gateway counts capacity in thousands of tokens per minute, and 0 is not a number. */
const capacityFor = (tpm: number) => Math.max(1, Math.ceil(tpm / 1000));

/** Wire path and alias api, per endpoint kind. Chat and embeddings do not share a route. */
const ROUTES = {
  chat: [{ api: 'v1/chat/completions', path: '/openai/v1/chat/completions' }],
  embeddings: [{ api: 'v1/embeddings', path: '/openai/v1/embeddings' }],
} as const;

type Endpoint = keyof typeof ROUTES;

export const createAiPublishModelAction = () =>
  createTemplateAction({
    id: 'ai:publish-model',
    description:
      'Publishes a model: the Foundry deployment, the gateway alias and its route, idempotently',
    schema: {
      input: z =>
        z.object({
          /** One identifier, three resources: the deployment, the provider model, the alias. */
          alias: z.string(),
          model: z.string(),
          /** Empty means: resolve the current version from the region's catalog. */
          version: z.string().optional(),
          sku: z.string().default('DataZoneStandard'),
          tpm: z.number(),
          endpoint: z.enum(['chat', 'embeddings']).default('chat'),
          owner: z.string(),
        }),
      output: z => z.object({
        deployment: z.string(),
        alias: z.string(),
        aliasUrl: z.string(),
        model: z.string(),
        version: z.string(),
        capacity: z.number(),
      }),
    },
    async handler(ctx) {
      const subscription = process.env.AZURE_SUBSCRIPTION_ID;
      const foundryRg = process.env.FOUNDRY_RESOURCE_GROUP;
      const account = process.env.FOUNDRY_ACCOUNT_NAME;
      const gwRg = process.env.AIGW_RESOURCE_GROUP;
      const gateway = process.env.AIGW_NAME;
      const location = process.env.FOUNDRY_LOCATION ?? 'westeurope';

      if (!armConfigured() || !subscription || !foundryRg || !account || !gwRg || !gateway) {
        throw new Error(
          'Publishing needs the same six values as the project action plus the gateway: ' +
            'AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, AZURE_SUBSCRIPTION_ID, ' +
            'FOUNDRY_RESOURCE_GROUP, FOUNDRY_ACCOUNT_NAME, AIGW_RESOURCE_GROUP, AIGW_NAME.',
        );
      }

      const { alias, model, sku, owner } = ctx.input;
      const endpoint: Endpoint = ctx.input.endpoint;
      const capacity = capacityFor(ctx.input.tpm);
      const headers = await armHeaders();
      const sub = armBase();
      const foundry = `${sub}/resourceGroups/${foundryRg}/providers/Microsoft.CognitiveServices/accounts/${account}`;
      const gw = `${sub}/resourceGroups/${gwRg}/providers/Microsoft.ApiManagement/aigateways/${gateway}/workspaces/default`;

      const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
      const get = async (url: string) => {
        const res = await fetch(url, { headers, method: 'GET' });
        return { status: res.status, text: await res.text() };
      };

      // ---- version ---------------------------------------------------------------
      // Never guessed in runtime and never hardcoded in the template: the catalog of the
      // region is the only place that knows which versions exist today.
      let version = ctx.input.version?.trim() ?? '';
      if (!version) {
        ctx.logger.info(`No version given: resolving ${model} from ${location}.`);
        const catalog = await get(
          `${sub}/providers/Microsoft.CognitiveServices/locations/${location}/models?api-version=${API}`,
        );
        if (catalog.status !== 200) {
          throw new Error(`Could not read the model catalog: ${catalog.status} ${catalog.text.slice(0, 300)}`);
        }
        const entries = (JSON.parse(catalog.text).value ?? [])
          .filter((m: any) => m?.model?.name === model && (m?.model?.skus ?? []).some((s: any) => s.name === sku))
          .filter((m: any) => !/deprecat|retir/i.test(String(m?.lifecycleStatus ?? '')))
          .sort((a: any, b: any) => String(b.model.version).localeCompare(String(a.model.version)));
        if (!entries.length) {
          throw new Error(
            `${model} with ${sku} is not offered in ${location}. Publish from the approved list, ` +
              'or fix the SKU: capacity nobody can buy is a plan, not a model.',
          );
        }
        version = entries[0].model.version;
        ctx.logger.info(`Resolved ${model} ${version} (${sku}) in ${location}.`);
      }

      // ---- 1. the deployment ------------------------------------------------------
      const depUrl = `${foundry}/deployments/${alias}?api-version=${API}`;
      const current = await get(depUrl);

      if (current.status === 200) {
        const body = JSON.parse(current.text);
        const same =
          body?.properties?.model?.name === model &&
          body?.properties?.model?.version === version &&
          body?.sku?.name === sku;
        if (!same) {
          throw new Error(
            `Deployment ${alias} already exists as ${body?.properties?.model?.name} ` +
              `${body?.properties?.model?.version} (${body?.sku?.name}). The provider does not change ` +
              'the model in place: publish a new alias and move the projects, or delete it in a runbook.',
          );
        }
        if (body?.sku?.capacity !== capacity) {
          ctx.logger.info(`Deployment ${alias} exists with capacity ${body.sku.capacity}: raising it to ${capacity}.`);
          const resized = await fetch(depUrl, {
            method: 'PUT',
            headers,
            body: JSON.stringify({ sku: { name: sku, capacity }, properties: { model: { format: 'OpenAI', name: model, version } } }),
          });
          if (!resized.ok) {
            throw new Error(`Could not resize ${alias}: ${resized.status} ${(await resized.text()).slice(0, 400)}`);
          }
        } else {
          ctx.logger.info(`Deployment ${alias} already exists with the same model and capacity: nothing to do.`);
        }
      } else if (current.status === 404) {
        ctx.logger.info(`Creating deployment ${alias} (${model} ${version}, ${sku}, ${capacity}k TPM). Azure takes one to three minutes.`);
        const created = await fetch(depUrl, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            sku: { name: sku, capacity },
            properties: {
              model: { format: 'OpenAI', name: model, version },
              versionUpgradeOption: 'OnceNewDefaultVersionAvailable',
            },
          }),
        });
        if (!created.ok) {
          const detail = await created.text();
          // A 409 with InsufficientQuota is the one error worth translating: it is a request
          // for quota, not a bug in the form.
          if (created.status === 409 && /InsufficientQuota/i.test(detail)) {
            throw new Error(
              `No quota left for ${model} (${sku}) in ${location}: ${detail.slice(0, 300)}. ` +
                'Free it in another deployment or ask for the increase before publishing.',
            );
          }
          throw new Error(`Deployment ${alias} failed: ${created.status} ${detail.slice(0, 500)}`);
        }
      } else {
        throw new Error(`Deployment lookup failed: ${current.status} ${current.text.slice(0, 300)}`);
      }

      // The PUT is accepted before the model exists. Everything downstream — the gateway,
      // the first call — needs it Succeeded, so wait here and not later.
      const deadline = Date.now() + 5 * 60_000;
      for (;;) {
        const state = await get(depUrl);
        if (state.status !== 200) {
          throw new Error(`Deployment ${alias} disappeared while provisioning: ${state.status}`);
        }
        const body = JSON.parse(state.text);
        const provisioning = body?.properties?.provisioningState;
        if (provisioning === 'Succeeded') {
          ctx.logger.info(`Deployment ${alias} is ready: ${body?.properties?.model?.name} ${body?.properties?.model?.version}, capacity ${body?.sku?.capacity}.`);
          break;
        }
        if (provisioning === 'Failed') {
          throw new Error(`Deployment ${alias} failed: ${JSON.stringify(body?.properties?.error ?? {}).slice(0, 500)}`);
        }
        if (Date.now() > deadline) {
          throw new Error(`Deployment ${alias} is still ${provisioning} after five minutes. Not publishing a gateway entry for it.`);
        }
        await sleep(5000);
      }

      // ---- 2. the model in the gateway --------------------------------------------
      const providers = await get(`${gw}/modelProviders?api-version=${GW_API}`);
      if (providers.status !== 200) {
        throw new Error(`Could not read the gateway providers: ${providers.status} ${providers.text.slice(0, 300)}`);
      }
      const foundryProviders = (JSON.parse(providers.text).value ?? []).filter(
        (p: any) => p?.properties?.modelProviderType === 'Foundry',
      );
      if (foundryProviders.length !== 1) {
        // More than one is a platform decision (which Foundry serves this gateway), not
        // something a form should guess.
        throw new Error(
          `The gateway has ${foundryProviders.length} Foundry providers: this form publishes to exactly one.`,
        );
      }
      const providerName = String(foundryProviders[0].name);
      const modelUrl = `${gw}/modelProviders/${providerName}/models/${alias}?api-version=${GW_API}`;
      const routes = ROUTES[endpoint];
      const modelBody = {
        properties: {
          displayName: alias,
          description: `${owner} · published from the golden path`,
          providerKind: 'Foundry',
          deployment: {
            resourceId: `${foundry}/deployments/${alias}`,
            // The gateway sends THIS value to the backend as the deployment path, not the
            // model family. Measured on 2026-12-03: with `text-embedding-3-small` here the
            // call answers 404 DeploymentNotFound even though the deployment is Succeeded;
            // with the deployment name it answers 200. The alias, the deployment and this
            // field are one name.
            modelName: alias,
            modelVersion: version,
          },
          endpoints: routes,
        },
      };

      const existingModel = await get(modelUrl);
      if (existingModel.status === 200) {
        const body = JSON.parse(existingModel.text);
        const sameDeployment = body?.properties?.deployment?.resourceId?.endsWith(`/deployments/${alias}`);
        const sameRoute = (body?.properties?.endpoints ?? []).some((e: any) => e.api === routes[0].api);
        if (!sameDeployment || !sameRoute) {
          throw new Error(
            `The gateway already publishes ${alias} with another deployment or route. ` +
              'An alias is a stable name: publish a new one instead of moving this one under the projects.',
          );
        }
        ctx.logger.info(`Gateway model ${alias} already exists and points at this deployment: nothing to do.`);
      } else if (existingModel.status === 404) {
        const created = await fetch(modelUrl, { method: 'PUT', headers, body: JSON.stringify(modelBody) });
        if (!created.ok) {
          throw new Error(`The gateway refused the model ${alias}: ${created.status} ${(await created.text()).slice(0, 500)}`);
        }
        ctx.logger.info(`Gateway model ${alias} created with route ${routes[0].path}.`);
      } else {
        throw new Error(`Gateway model lookup failed: ${existingModel.status} ${existingModel.text.slice(0, 300)}`);
      }

      // ---- 3. the alias the projects call -----------------------------------------
      const aliasUrl = `${gw}/aliases/${alias}?api-version=${GW_API}`;
      const existingAlias = await get(aliasUrl);
      if (existingAlias.status === 404) {
        const created = await fetch(aliasUrl, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            properties: {
              aliasName: alias,
              description: 'Stable name served by the gateway',
              backendModels: [
                {
                  // The provider's model, not the deployment: the gateway resolves the
                  // deployment through the provider entry written above.
                  resourceId: `${gw}/modelProviders/${providerName}/models/${alias}`,
                  priority: 0,
                  weight: 1,
                },
              ],
              selectionOrder: ['priority'],
            },
          }),
        });
        if (!created.ok) {
          throw new Error(`The gateway refused the alias ${alias}: ${created.status} ${(await created.text()).slice(0, 500)}`);
        }
        ctx.logger.info(`Alias ${alias} published.`);
      } else if (existingAlias.status === 200) {
        ctx.logger.info(`Alias ${alias} already exists: nothing to do.`);
      } else {
        throw new Error(`Alias lookup failed: ${existingAlias.status} ${existingAlias.text.slice(0, 300)}`);
      }

      // Read the URL back. The host carries a generated suffix, so a URL built with strings
      // is a 404 waiting for the session to start.
      const published = await get(aliasUrl);
      if (published.status !== 200) {
        throw new Error(`Could not read back the alias ${alias}: ${published.status}`);
      }
      const gatewayEndpoints = JSON.parse(published.text)?.properties?.gatewayEndpoints ?? [];
      const url: string | undefined = gatewayEndpoints.find((e: any) => e.api === routes[0].api)?.url
        ?? gatewayEndpoints[0]?.url;
      if (!url) {
        throw new Error(`Alias ${alias} has no gateway endpoint yet: the route was not mapped.`);
      }

      ctx.output('deployment', alias);
      ctx.output('alias', alias);
      ctx.output('aliasUrl', url);
      ctx.output('model', model);
      ctx.output('version', version);
      ctx.output('capacity', capacity);
      ctx.logger.info(`Published ${alias}: ${model} ${version}, ${capacity}k TPM, ${url}`);
    },
  });
