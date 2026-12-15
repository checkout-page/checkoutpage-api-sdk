import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from '../../client';
import type { RequestOptions } from '../../client';
import type { SegmentRule } from '../../types';
import { SegmentResource } from './segments';

const SEGMENT_ID = '65f4a1c2e4a9f3d2b1c0a9e8';
const TAG_ID = '65f4a1c2e4a9f3d2b1c0a9e9';

const rule: SegmentRule = {
  match: 'all',
  rules: [{ match: 'any', rules: [{ type: 'tag', tag: TAG_ID }] }],
};

describe('SegmentResource', () => {
  let client: CheckoutPageApiClient;
  let segments: SegmentResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    segments = new SegmentResource(client);
  });

  const cases: Array<[string, () => Promise<unknown>, RequestOptions]> = [
    [
      'list sends archived and limit as strings',
      () => segments.list({ archived: true, limit: 10, starting_after: SEGMENT_ID }),
      {
        method: 'GET',
        path: '/v1/segments/',
        query: {
          archived: 'true',
          limit: '10',
          starting_after: SEGMENT_ID,
          ending_before: undefined,
        },
      },
    ],
    [
      'list sends only undefined values without arguments',
      () => segments.list(),
      {
        method: 'GET',
        path: '/v1/segments/',
        query: {
          archived: undefined,
          limit: undefined,
          starting_after: undefined,
          ending_before: undefined,
        },
      },
    ],
    [
      'create POSTs the name and rule',
      () => segments.create({ name: 'Members', rule }),
      { method: 'POST', path: '/v1/segments/', body: { name: 'Members', rule } },
    ],
    [
      'get GETs one segment',
      () => segments.get(SEGMENT_ID),
      { method: 'GET', path: `/v1/segments/${SEGMENT_ID}` },
    ],
    [
      'update PATCHes the fields sent',
      () => segments.update(SEGMENT_ID, { note: 'Paid members only' }),
      { method: 'PATCH', path: `/v1/segments/${SEGMENT_ID}`, body: { note: 'Paid members only' } },
    ],
    [
      'delete DELETEs one segment',
      () => segments.delete(SEGMENT_ID),
      { method: 'DELETE', path: `/v1/segments/${SEGMENT_ID}` },
    ],
    [
      'archive POSTs to the archive path',
      () => segments.archive(SEGMENT_ID),
      { method: 'POST', path: `/v1/segments/${SEGMENT_ID}/archive` },
    ],
    [
      'unarchive POSTs to the unarchive path',
      () => segments.unarchive(SEGMENT_ID),
      { method: 'POST', path: `/v1/segments/${SEGMENT_ID}/unarchive` },
    ],
    [
      'preview POSTs the rule',
      () => segments.preview({ rule }),
      { method: 'POST', path: '/v1/segments/preview', body: { rule } },
    ],
  ];

  it.each(cases)('%s', async (_name, call, expected) => {
    const response = { data: {} };
    vi.spyOn(client, 'request').mockResolvedValue(response);

    await expect(call()).resolves.toBe(response);
    expect(client.request).toHaveBeenCalledWith(expected);
  });

  it('encodes the segment ID in the path', async () => {
    vi.spyOn(client, 'request').mockResolvedValue({ data: {} });

    await segments.get('a/b');

    expect(client.request).toHaveBeenCalledWith({ method: 'GET', path: '/v1/segments/a%2Fb' });
  });

  it('throws without a segment ID', async () => {
    await expect(segments.get('')).rejects.toThrow('Segment ID is required');
  });

  it('propagates errors from the client', async () => {
    vi.spyOn(client, 'request').mockRejectedValue(new Error('Segment in use'));

    await expect(segments.delete(SEGMENT_ID)).rejects.toThrow('Segment in use');
  });
});
