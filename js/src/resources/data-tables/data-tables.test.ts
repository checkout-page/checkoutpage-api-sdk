import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from '../../client';
import type { RequestOptions } from '../../client';
import { createCheckoutPageClient } from '../../index';
import { DataTableRecordsResource, DataTablesResource } from './data-tables';

const TABLE_ID = '65f4a1c2e4a9f3d2b1c0a9e8';
const RECORD_ID = '65f4a1c2e4a9f3d2b1c0a9e9';
const CUSTOMER_ID = '65f4a1c2e4a9f3d2b1c0a9e7';

describe('DataTablesResource', () => {
  let client: CheckoutPageApiClient;
  let dataTables: DataTablesResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    dataTables = new DataTablesResource(client);
  });

  const cases: Array<[string, () => Promise<unknown>, RequestOptions]> = [
    [
      'list sends limit as a string',
      () => dataTables.list({ limit: 50, starting_after: TABLE_ID }),
      {
        method: 'GET',
        path: '/v1/data-tables/',
        query: { limit: '50', starting_after: TABLE_ID, ending_before: undefined },
      },
    ],
    [
      'get GETs a table by ID',
      () => dataTables.get(TABLE_ID),
      { method: 'GET', path: `/v1/data-tables/${TABLE_ID}` },
    ],
    [
      'get GETs a table by key',
      () => dataTables.get('posts'),
      { method: 'GET', path: '/v1/data-tables/posts' },
    ],
    [
      'records.list sends the filters',
      () =>
        dataTables.records.list('posts', {
          limit: 10,
          customerId: CUSTOMER_ID,
          createdAfter: '2026-01-01T00:00:00Z',
        }),
      {
        method: 'GET',
        path: '/v1/data-tables/posts/records',
        query: {
          limit: '10',
          starting_after: undefined,
          ending_before: undefined,
          customerId: CUSTOMER_ID,
          createdAfter: '2026-01-01T00:00:00Z',
          createdBefore: undefined,
        },
      },
    ],
    [
      'records.get GETs one record',
      () => dataTables.records.get(TABLE_ID, RECORD_ID),
      { method: 'GET', path: `/v1/data-tables/${TABLE_ID}/records/${RECORD_ID}` },
    ],
    [
      'records.create POSTs the owner and values',
      () =>
        dataTables.records.create('posts', {
          customerId: CUSTOMER_ID,
          data: { title: 'Hello world', likes: 3 },
        }),
      {
        method: 'POST',
        path: '/v1/data-tables/posts/records',
        body: { customerId: CUSTOMER_ID, data: { title: 'Hello world', likes: 3 } },
      },
    ],
    [
      'records.update PATCHes the values sent, with null to clear',
      () => dataTables.records.update('posts', RECORD_ID, { data: { likes: 4, summary: null } }),
      {
        method: 'PATCH',
        path: `/v1/data-tables/posts/records/${RECORD_ID}`,
        body: { data: { likes: 4, summary: null } },
      },
    ],
    [
      'records.delete DELETEs one record',
      () => dataTables.records.delete('posts', RECORD_ID),
      { method: 'DELETE', path: `/v1/data-tables/posts/records/${RECORD_ID}` },
    ],
  ];

  it.each(cases)('%s', async (_name, call, expected) => {
    const response = { data: {} };
    vi.spyOn(client, 'request').mockResolvedValue(response);

    await expect(call()).resolves.toBe(response);
    expect(client.request).toHaveBeenCalledWith(expected);
  });

  it('encodes a table key in the path', async () => {
    vi.spyOn(client, 'request').mockResolvedValue({ data: {} });

    await dataTables.get('a/b');

    expect(client.request).toHaveBeenCalledWith({ method: 'GET', path: '/v1/data-tables/a%2Fb' });
  });

  it('throws without a table ID or key', async () => {
    await expect(dataTables.get('')).rejects.toThrow('Table ID or key is required');
    await expect(dataTables.records.list('')).rejects.toThrow('Table ID or key is required');
  });

  it('throws without a record ID', async () => {
    await expect(dataTables.records.get('posts', '')).rejects.toThrow('Record ID is required');
    await expect(dataTables.records.delete('posts', '')).rejects.toThrow('Record ID is required');
  });

  it('is reached as client.dataTables with records nested under it', () => {
    const sdk = createCheckoutPageClient({ apiKey: 'test_api_key' });

    expect(sdk.dataTables).toBeInstanceOf(DataTablesResource);
    expect(sdk.dataTables.records).toBeInstanceOf(DataTableRecordsResource);
  });
});
