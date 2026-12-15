import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from '../../client';
import type { RequestOptions } from '../../client';
import { StoresResource } from './stores';

const STORE_ID = '65f4a1c2e4a9f3d2b1c0a9e1';
const EVENT_ID = '65f4a1c2e4a9f3d2b1c0a9e2';
const PRODUCT_ID = '65f4a1c2e4a9f3d2b1c0a9e3';
const FIELD_ID = '65f4a1c2e4a9f3d2b1c0a9e4';
const BASE = `/v1/stores/${STORE_ID}`;

describe('StoresResource', () => {
  let client: CheckoutPageApiClient;
  let stores: StoresResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    stores = new StoresResource(client);
  });

  const page = { limit: undefined, starting_after: undefined, ending_before: undefined };

  const cases: Array<[string, () => Promise<unknown>, RequestOptions]> = [
    [
      'create POSTs an empty body',
      () => stores.create(),
      { method: 'POST', path: '/v1/stores/', body: {} },
    ],
    ['get GETs the store', () => stores.get(STORE_ID), { method: 'GET', path: BASE }],
    [
      'update PATCHes the settings sent',
      () => stores.update(STORE_ID, { status: 'published' }),
      { method: 'PATCH', path: BASE, body: { status: 'published' } },
    ],
    [
      'events.list sends limit as a string',
      () => stores.events.list(STORE_ID, { limit: 5 }),
      { method: 'GET', path: `${BASE}/events`, query: { ...page, limit: '5' } },
    ],
    [
      'events.create POSTs the event IDs',
      () => stores.events.create(STORE_ID, { eventIds: [EVENT_ID] }),
      { method: 'POST', path: `${BASE}/events`, body: { eventIds: [EVENT_ID] } },
    ],
    [
      'events.delete DELETEs one event',
      () => stores.events.delete(STORE_ID, EVENT_ID),
      { method: 'DELETE', path: `${BASE}/events/${EVENT_ID}` },
    ],
    [
      'products.list sends no filters by default',
      () => stores.products.list(STORE_ID),
      { method: 'GET', path: `${BASE}/products`, query: page },
    ],
    [
      'products.create POSTs the product IDs',
      () => stores.products.create(STORE_ID, { productIds: [PRODUCT_ID] }),
      { method: 'POST', path: `${BASE}/products`, body: { productIds: [PRODUCT_ID] } },
    ],
    [
      'products.update PATCHes one product',
      () => stores.products.update(STORE_ID, PRODUCT_ID, { position: 0 }),
      { method: 'PATCH', path: `${BASE}/products/${PRODUCT_ID}`, body: { position: 0 } },
    ],
    [
      'products.delete DELETEs one product',
      () => stores.products.delete(STORE_ID, PRODUCT_ID),
      { method: 'DELETE', path: `${BASE}/products/${PRODUCT_ID}` },
    ],
    [
      'fields.list GETs the fields',
      () => stores.fields.list(STORE_ID),
      { method: 'GET', path: `${BASE}/fields` },
    ],
    [
      'fields.create POSTs the field',
      () => stores.fields.create(STORE_ID, { label: 'Handicap' }),
      { method: 'POST', path: `${BASE}/fields`, body: { label: 'Handicap' } },
    ],
    [
      'fields.get GETs one field',
      () => stores.fields.get(STORE_ID, FIELD_ID),
      { method: 'GET', path: `${BASE}/fields/${FIELD_ID}` },
    ],
    [
      'fields.update PATCHes one field',
      () => stores.fields.update(STORE_ID, FIELD_ID, { required: true }),
      { method: 'PATCH', path: `${BASE}/fields/${FIELD_ID}`, body: { required: true } },
    ],
    [
      'fields.delete DELETEs one field',
      () => stores.fields.delete(STORE_ID, FIELD_ID),
      { method: 'DELETE', path: `${BASE}/fields/${FIELD_ID}` },
    ],
    [
      'orderBumps.list GETs the bumps',
      () => stores.orderBumps.list(STORE_ID),
      { method: 'GET', path: `${BASE}/order-bumps` },
    ],
    [
      'orderBumps.create POSTs the bump',
      () =>
        stores.orderBumps.create(STORE_ID, {
          productId: PRODUCT_ID,
          offeredWithProductIds: [PRODUCT_ID],
        }),
      {
        method: 'POST',
        path: `${BASE}/order-bumps`,
        body: { productId: PRODUCT_ID, offeredWithProductIds: [PRODUCT_ID] },
      },
    ],
    [
      'orderBumps.update PATCHes one bump',
      () => stores.orderBumps.update(STORE_ID, PRODUCT_ID, { enabled: false }),
      { method: 'PATCH', path: `${BASE}/order-bumps/${PRODUCT_ID}`, body: { enabled: false } },
    ],
    [
      'orderBumps.delete DELETEs one bump',
      () => stores.orderBumps.delete(STORE_ID, PRODUCT_ID),
      { method: 'DELETE', path: `${BASE}/order-bumps/${PRODUCT_ID}` },
    ],
    [
      'orderBumps.reorder POSTs the full order',
      () => stores.orderBumps.reorder(STORE_ID, { productIds: [PRODUCT_ID] }),
      { method: 'POST', path: `${BASE}/order-bumps/reorder`, body: { productIds: [PRODUCT_ID] } },
    ],
    [
      'signups.list sends every filter',
      () =>
        stores.signups.list(STORE_ID, {
          status: 'confirmed',
          search: 'erik',
          createdAfter: '2026-01-01',
          createdBefore: '2026-12-31',
          limit: 20,
        }),
      {
        method: 'GET',
        path: `${BASE}/signups`,
        query: {
          status: 'confirmed',
          search: 'erik',
          createdAfter: '2026-01-01',
          createdBefore: '2026-12-31',
          ...page,
          limit: '20',
        },
      },
    ],
  ];

  it.each(cases)('%s', async (_name, call, expected) => {
    const response = { data: {} };
    vi.spyOn(client, 'request').mockResolvedValue(response);

    await expect(call()).resolves.toBe(response);
    expect(client.request).toHaveBeenCalledWith(expected);
  });

  it('throws without a store ID', async () => {
    await expect(stores.get('')).rejects.toThrow('Store ID is required');
    await expect(stores.events.list('')).rejects.toThrow('Store ID is required');
  });

  it('throws without a child ID', async () => {
    await expect(stores.events.delete(STORE_ID, '')).rejects.toThrow('Event ID is required');
    await expect(stores.fields.get(STORE_ID, '')).rejects.toThrow('Field ID is required');
    await expect(stores.orderBumps.delete(STORE_ID, '')).rejects.toThrow('Product ID is required');
  });
});
