import fs from 'fs';
import path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from './client';
import { createCheckoutPageClient } from './index';

type SpecOperation = { operationId?: string };
type SdkMethod = (...args: unknown[]) => Promise<unknown>;

const spec: { paths: Record<string, Record<string, SpecOperation>> } = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../spec/openapi.json'), 'utf-8')
);

const operations = Object.entries(spec.paths).flatMap(([route, methods]) =>
  Object.entries(methods)
    .filter(([, op]) => op?.operationId)
    .map(([method, op]) => ({
      method: method.toUpperCase(),
      route,
      operationId: op.operationId as string,
    }))
);

// `files/upload` refuses an empty call, and `account/get` sits on `accounts`.
const PARAMS: Record<string, unknown> = {
  'files/upload': { file: new Blob(['x']), purpose: 'file' },
};
const RESOURCES: Record<string, string> = { account: 'accounts' };

const camelCase = (segment: string) =>
  segment.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function sdkMethodFor(operationId: string): SdkMethod {
  const segments = operationId.split('/').map(camelCase);
  const verb = segments.pop() as string;
  let resource: unknown = createCheckoutPageClient({ apiKey: 'test_api_key' });
  for (const segment of segments) {
    const key = RESOURCES[segment] ?? segment;
    resource = (resource as Record<string, unknown> | undefined)?.[key];
  }
  const method = (resource as Record<string, unknown> | undefined)?.[verb];
  if (typeof method !== 'function') {
    throw new Error(`No SDK method for ${operationId}`);
  }
  return (method as SdkMethod).bind(resource);
}

describe('every endpoint in the OpenAPI spec has an SDK method', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(operations)(
    '$operationId sends $method $route',
    async ({ method, route, operationId }) => {
      const sent: { method: string; path: string }[] = [];
      vi.spyOn(CheckoutPageApiClient.prototype, 'request').mockImplementation(async (options) => {
        sent.push(options);
        return { data: {} } as never;
      });
      vi.spyOn(CheckoutPageApiClient.prototype, 'requestRaw').mockImplementation(
        async (options) => {
          sent.push(options);
          return new ArrayBuffer(0);
        }
      );

      const params = route.match(/:\w+/g) ?? [];
      const args = params.map((param) => `${param.slice(1)}_123`);
      await sdkMethodFor(operationId)(...args, PARAMS[operationId] ?? {});

      expect(sent).toHaveLength(1);
      expect(sent[0].method).toBe(method);
      expect(sent[0].path).toBe(route.replace(/:(\w+)/g, '$1_123'));
    }
  );
});
