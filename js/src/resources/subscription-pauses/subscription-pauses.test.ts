import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from '../../client';
import type { RequestOptions } from '../../client';
import { SubscriptionPauseResource } from './subscription-pauses';

const PAGE_ID = '65f4a1c2e4a9f3d2b1c0a9e8';
const PRODUCT_ID = '65f4a1c2e4a9f3d2b1c0a9e7';

describe('SubscriptionPauseResource', () => {
  let client: CheckoutPageApiClient;
  let pauses: SubscriptionPauseResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    pauses = new SubscriptionPauseResource(client);
  });

  const cases: Array<[string, () => Promise<unknown>, RequestOptions]> = [
    [
      'preview joins the price keys with commas',
      () =>
        pauses.preview({
          pageId: PAGE_ID,
          startsOn: '2027-01-01',
          resumeOn: '2027-03-01',
          timeZone: 'Europe/Stockholm',
          prices: ['monthly', 'yearly'],
        }),
      {
        method: 'GET',
        path: '/v1/subscription-pauses/preview',
        query: {
          pageId: PAGE_ID,
          productId: undefined,
          payments: undefined,
          startsOn: '2027-01-01',
          resumeOn: '2027-03-01',
          timeZone: 'Europe/Stockholm',
          prices: 'monthly,yearly',
        },
      },
    ],
    [
      'preview sends a number of payments and no prices',
      () => pauses.preview({ productId: PRODUCT_ID, payments: 2 }),
      {
        method: 'GET',
        path: '/v1/subscription-pauses/preview',
        query: {
          pageId: undefined,
          productId: PRODUCT_ID,
          payments: 2,
          startsOn: undefined,
          resumeOn: undefined,
          timeZone: undefined,
          prices: undefined,
        },
      },
    ],
    [
      'create POSTs the pause',
      () => pauses.create({ pageId: PAGE_ID, payments: 1, sendCustomerEmail: true }),
      {
        method: 'POST',
        path: '/v1/subscription-pauses/',
        body: { pageId: PAGE_ID, payments: 1, sendCustomerEmail: true },
      },
    ],
    [
      'latest GETs with the page or product as query params',
      () => pauses.latest({ productId: PRODUCT_ID }),
      {
        method: 'GET',
        path: '/v1/subscription-pauses/latest',
        query: { pageId: undefined, productId: PRODUCT_ID },
      },
    ],
    [
      'cancelScheduled POSTs to the scheduled cancel path',
      () => pauses.cancelScheduled({ pageId: PAGE_ID }),
      {
        method: 'POST',
        path: '/v1/subscription-pauses/scheduled/cancel',
        body: { pageId: PAGE_ID },
      },
    ],
    [
      'resumePreview sends includeIndividual as a string',
      () => pauses.resumePreview({ pageId: PAGE_ID, includeIndividual: true }),
      {
        method: 'GET',
        path: '/v1/subscription-pauses/resume/preview',
        query: { pageId: PAGE_ID, productId: undefined, includeIndividual: 'true' },
      },
    ],
    [
      'resume POSTs the page and options',
      () => pauses.resume({ pageId: PAGE_ID, includeIndividual: false, prices: ['monthly'] }),
      {
        method: 'POST',
        path: '/v1/subscription-pauses/resume',
        body: { pageId: PAGE_ID, includeIndividual: false, prices: ['monthly'] },
      },
    ],
  ];

  it.each(cases)('%s', async (_name, call, expected) => {
    const response = { data: {} };
    vi.spyOn(client, 'request').mockResolvedValue(response);

    await expect(call()).resolves.toBe(response);
    expect(client.request).toHaveBeenCalledWith(expected);
  });
});
