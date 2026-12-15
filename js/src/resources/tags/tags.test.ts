import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from '../../client';
import type { RequestOptions } from '../../client';
import { TagResource } from './tags';

const TAG_ID = '65f4a1c2e4a9f3d2b1c0a9e9';

describe('TagResource', () => {
  let client: CheckoutPageApiClient;
  let tags: TagResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    tags = new TagResource(client);
  });

  const cases: Array<[string, () => Promise<unknown>, RequestOptions]> = [
    [
      'list sends limit as a string',
      () => tags.list({ limit: 50, ending_before: TAG_ID }),
      {
        method: 'GET',
        path: '/v1/tags/',
        query: { limit: '50', starting_after: undefined, ending_before: TAG_ID },
      },
    ],
    [
      'create POSTs the name and note',
      () => tags.create({ name: 'VIP', note: 'Top spenders' }),
      { method: 'POST', path: '/v1/tags/', body: { name: 'VIP', note: 'Top spenders' } },
    ],
    ['get GETs one tag', () => tags.get(TAG_ID), { method: 'GET', path: `/v1/tags/${TAG_ID}` }],
    [
      'update PATCHes the fields sent',
      () => tags.update(TAG_ID, { name: 'VIPs' }),
      { method: 'PATCH', path: `/v1/tags/${TAG_ID}`, body: { name: 'VIPs' } },
    ],
    [
      'delete DELETEs one tag',
      () => tags.delete(TAG_ID),
      { method: 'DELETE', path: `/v1/tags/${TAG_ID}` },
    ],
  ];

  it.each(cases)('%s', async (_name, call, expected) => {
    const response = { data: {} };
    vi.spyOn(client, 'request').mockResolvedValue(response);

    await expect(call()).resolves.toBe(response);
    expect(client.request).toHaveBeenCalledWith(expected);
  });

  it('throws without a tag ID', async () => {
    await expect(tags.update('', { name: 'x' })).rejects.toThrow('Tag ID is required');
  });
});
