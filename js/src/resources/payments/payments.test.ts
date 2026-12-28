import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PaymentResource } from './payments';
import { CheckoutPageApiClient } from '../../client';
import type {
  CancelPaymentParams,
  CancelPaymentResponse,
  PaymentList,
  PaymentResponse,
  RefundParams,
  RefundPaymentResponse,
} from '../../types';

const PAYMENT_ID_1 = '6812fe6e9f39b6760576f01c';
const PAYMENT_ID_2 = '6812fe6e9f39b6760576f01d';
const PAGE_ID = '67fcbdac6a91c25ef2d3534a';
const CUSTOMER_ID = '507f1f77bcf86cd799439010';
const PRODUCT_ID = '507f1f77bcf86cd799439020';
const CURSOR_1 = '507f1f77bcf86cd799439011';
const CURSOR_2 = '507f1f77bcf86cd799439012';

const BASE_PAYMENT: PaymentList['data'][number] = {
  id: PAYMENT_ID_1,
  amount: 10000,
  status: 'paid',
  currency: 'usd',
  taxBreakdown: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

const DEFAULT_QUERY = {
  search: undefined,
  status: undefined,
  orderStatus: undefined,
  pageId: undefined,
  customerId: undefined,
  orderId: undefined,
  couponCode: undefined,
  productId: undefined,
  createdAfter: undefined,
  createdBefore: undefined,
  abandonmentStatus: undefined,
  livemode: undefined,
  limit: undefined,
  starting_after: undefined,
  ending_before: undefined,
};

describe('PaymentResource', () => {
  let client: CheckoutPageApiClient;
  let paymentResource: PaymentResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    paymentResource = new PaymentResource(client);
  });

  describe('get', () => {
    it('should fetch a payment by id', async () => {
      const mockPayment: PaymentResponse = { data: BASE_PAYMENT };
      vi.spyOn(client, 'request').mockResolvedValue(mockPayment);

      const result = await paymentResource.get(PAYMENT_ID_1);

      expect(result).toEqual(mockPayment);
      expect(result.data.id).toBe(PAYMENT_ID_1);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/payments/${PAYMENT_ID_1}`,
        query: { livemode: undefined },
      });
    });

    it('should send livemode as a string to read a test-mode payment', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: BASE_PAYMENT });

      await paymentResource.get(PAYMENT_ID_1, { livemode: false });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/payments/${PAYMENT_ID_1}`,
        query: { livemode: 'false' },
      });
    });

    it('should send no livemode when it is omitted', async () => {
      const spy = vi.spyOn(client, 'request').mockResolvedValue({ data: BASE_PAYMENT });

      await paymentResource.get(PAYMENT_ID_1);

      expect(spy.mock.calls[0][0].query?.livemode).toBeUndefined();
    });

    it('should throw error for missing payment id', async () => {
      await expect(paymentResource.get('')).rejects.toThrow('Payment ID is required');
    });
  });

  describe('list', () => {
    it('should call the payments endpoint with all default query params when called with no args', async () => {
      const mockPaymentList: PaymentList = { data: [], total: 0, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockPaymentList);

      await paymentResource.list();

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: DEFAULT_QUERY,
        path: '/v1/payments/',
      });
    });

    it('should return the response from the client', async () => {
      const mockPaymentList: PaymentList = {
        data: [BASE_PAYMENT, { ...BASE_PAYMENT, id: PAYMENT_ID_2, amount: 25000, status: 'pending' }],
        total: 2,
        has_more: false,
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockPaymentList);

      const result = await paymentResource.list();

      expect(result).toEqual(mockPaymentList);
      expect(result.data).toHaveLength(2);
    });

    it('should return empty list when no payments exist', async () => {
      const mockPaymentList: PaymentList = { data: [], total: 0, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockPaymentList);

      const result = await paymentResource.list();

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.has_more).toBe(false);
    });

    // Pagination

    it('should pass limit as a string', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ limit: 10 });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ limit: '10' }) }),
      );
    });

    it('should pass starting_after for cursor pagination', async () => {
      const mockList: PaymentList = { data: [BASE_PAYMENT], total: 100, has_more: true };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      await paymentResource.list({ limit: 10, starting_after: CURSOR_1 });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, limit: '10', starting_after: CURSOR_1 },
        path: '/v1/payments/',
      });
    });

    it('should pass ending_before for cursor pagination', async () => {
      const mockList: PaymentList = { data: [BASE_PAYMENT], total: 100, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      await paymentResource.list({ limit: 10, ending_before: CURSOR_2 });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, limit: '10', ending_before: CURSOR_2 },
        path: '/v1/payments/',
      });
    });

    /**
     * Demonstrates how a consumer drives forward/backward pagination
     * through the SDK: walk forward with `starting_after`, walk back with
     * `ending_before`. The server returns pages newest-first.
     */
    it('demonstrates a forward and backward pagination flow', async () => {
      const stub = (id: string): PaymentList['data'][number] => ({ ...BASE_PAYMENT, id });
      const PAGE_1: PaymentList = { data: [stub('pay5'), stub('pay4')], has_more: true, total: 5 };
      const PAGE_2: PaymentList = { data: [stub('pay3'), stub('pay2')], has_more: true, total: 5 };

      const spy = vi
        .spyOn(client, 'request')
        .mockResolvedValueOnce(PAGE_1)
        .mockResolvedValueOnce(PAGE_2)
        .mockResolvedValueOnce({ ...PAGE_1, has_more: false });

      await paymentResource.list({ limit: 2 });
      await paymentResource.list({ limit: 2, starting_after: PAGE_1.data[1].id });
      await paymentResource.list({ limit: 2, ending_before: PAGE_2.data[0].id });

      expect(spy.mock.calls[0][0].query.starting_after).toBeUndefined();
      expect(spy.mock.calls[0][0].query.ending_before).toBeUndefined();
      expect(spy.mock.calls[1][0].query).toMatchObject({ limit: '2', starting_after: 'pay4' });
      expect(spy.mock.calls[1][0].query.ending_before).toBeUndefined();
      expect(spy.mock.calls[2][0].query).toMatchObject({ limit: '2', ending_before: 'pay3' });
      expect(spy.mock.calls[2][0].query.starting_after).toBeUndefined();
    });

    // Existing filters

    it('should pass search param', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ search: 'test@example.com' });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ search: 'test@example.com' }) }),
      );
    });

    it('should pass status filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ status: 'paid' });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ status: 'paid' }) }),
      );
    });

    it('should pass orderStatus filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ orderStatus: 'archived' });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ orderStatus: 'archived' }) }),
      );
    });

    it('should pass pageId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ pageId: PAGE_ID });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ pageId: PAGE_ID }) }),
      );
    });

    // New filters

    it('should pass customerId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ customerId: CUSTOMER_ID });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, customerId: CUSTOMER_ID },
        path: '/v1/payments/',
      });
    });

    it('should pass orderId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ orderId: 'ORD-9182' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, orderId: 'ORD-9182' },
        path: '/v1/payments/',
      });
    });

    it('should pass couponCode filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ couponCode: 'SUMMER20' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, couponCode: 'SUMMER20' },
        path: '/v1/payments/',
      });
    });

    it('should pass productId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ productId: PRODUCT_ID });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, productId: PRODUCT_ID },
        path: '/v1/payments/',
      });
    });

    it('should pass createdAfter filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ createdAfter: '2025-01-01T00:00:00Z' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, createdAfter: '2025-01-01T00:00:00Z' },
        path: '/v1/payments/',
      });
    });

    it('should pass createdBefore filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ createdBefore: '2025-01-31T23:59:59Z' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, createdBefore: '2025-01-31T23:59:59Z' },
        path: '/v1/payments/',
      });
    });

    it('should pass both createdAfter and createdBefore for a date range', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({
        createdAfter: '2025-01-01T00:00:00Z',
        createdBefore: '2025-01-31T23:59:59Z',
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          ...DEFAULT_QUERY,
          createdAfter: '2025-01-01T00:00:00Z',
          createdBefore: '2025-01-31T23:59:59Z',
        },
        path: '/v1/payments/',
      });
    });

    it('should pass abandonmentStatus=abandoned', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ abandonmentStatus: 'abandoned' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, abandonmentStatus: 'abandoned' },
        path: '/v1/payments/',
      });
    });

    it('should pass abandonmentStatus=recovered', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ abandonmentStatus: 'recovered' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, abandonmentStatus: 'recovered' },
        path: '/v1/payments/',
      });
    });

    it('should pass livemode false as a string to list test-mode payments', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ livemode: false });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, livemode: 'false' },
        path: '/v1/payments/',
      });
    });

    it('should pass livemode true as a string', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ livemode: true });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ livemode: 'true' }) })
      );
    });

    it('should send no livemode when it is omitted from a list', async () => {
      const spy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: [], total: 0, has_more: false });

      await paymentResource.list({ status: 'paid' });

      expect(spy.mock.calls[0][0].query?.livemode).toBeUndefined();
    });

    it('should pass all filters together', async () => {
      const mockList: PaymentList = { data: [BASE_PAYMENT], total: 1, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      await paymentResource.list({
        search: 'test@example.com',
        status: 'paid',
        orderStatus: 'active',
        pageId: PAGE_ID,
        customerId: CUSTOMER_ID,
        orderId: 'ORD-9182',
        couponCode: 'SUMMER20',
        productId: PRODUCT_ID,
        createdAfter: '2025-01-01T00:00:00Z',
        createdBefore: '2025-01-31T23:59:59Z',
        abandonmentStatus: 'abandoned',
        limit: 20,
        starting_after: CURSOR_1,
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: 'test@example.com',
          status: 'paid',
          orderStatus: 'active',
          pageId: PAGE_ID,
          customerId: CUSTOMER_ID,
          orderId: 'ORD-9182',
          couponCode: 'SUMMER20',
          productId: PRODUCT_ID,
          createdAfter: '2025-01-01T00:00:00Z',
          createdBefore: '2025-01-31T23:59:59Z',
          abandonmentStatus: 'abandoned',
          limit: '20',
          starting_after: CURSOR_1,
          ending_before: undefined,
        },
        path: '/v1/payments/',
      });
    });

    // priceId field

    it('Payment.priceId is typed as string | null | undefined and accessible without a cast', () => {
      const payment: PaymentList['data'][number] = {
        ...BASE_PAYMENT,
        priceId: 'price_abc123',
      };
      // TypeScript would error here if priceId were not on the type.
      const priceId: string | null | undefined = payment.priceId;
      expect(priceId).toBe('price_abc123');
    });

    it('Payment.priceId accepts null without a cast', () => {
      const payment: PaymentList['data'][number] = {
        ...BASE_PAYMENT,
        priceId: null,
      };
      const priceId: string | null | undefined = payment.priceId;
      expect(priceId).toBeNull();
    });

    it('Payment.priceId is undefined when absent', () => {
      const payment: PaymentList['data'][number] = { ...BASE_PAYMENT };
      const priceId: string | null | undefined = payment.priceId;
      expect(priceId).toBeUndefined();
    });

    it('should return payment with priceId from the client', async () => {
      const PRICE_ID = 'price_abc123';
      const mockList: PaymentList = {
        data: [{ ...BASE_PAYMENT, priceId: PRICE_ID }],
        total: 1,
        has_more: false,
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      const result = await paymentResource.list();

      expect(result.data[0].priceId).toBe(PRICE_ID);
    });

    it('should return the priceSnapshot from the client', async () => {
      const priceSnapshot = {
        priceId: 'price_abc123',
        reference: 'pro-monthly',
        label: 'Pro',
        billingType: 'one_time',
        amount: 10000,
        currency: 'usd',
      };
      const mockList: PaymentList = {
        data: [{ ...BASE_PAYMENT, priceSnapshot }],
        total: 1,
        has_more: false,
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      const result = await paymentResource.list();

      expect(result.data[0].priceSnapshot).toEqual(priceSnapshot);
    });
  });

  describe('cancel', () => {
    const CANCELED_PAYMENT: CancelPaymentResponse = {
      data: {
        ...BASE_PAYMENT,
        orderStatus: 'canceled',
        canceledAt: '2026-10-16T09:00:00.000Z',
        canceledReason: 'Customer asked to cancel',
        canceledByApiKey: '507f1f77bcf86cd799439030',
        canceledByApiKeyName: 'CRM sync',
      },
    };

    it('POSTs the params as the body and returns the raw response', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(CANCELED_PAYMENT);

      const params: CancelPaymentParams = {
        reason: 'Customer asked to cancel',
        sendCancellationEmail: true,
      };
      const result = await paymentResource.cancel(PAYMENT_ID_1, params);

      expect(result).toEqual(CANCELED_PAYMENT);
      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: `/v1/payments/${PAYMENT_ID_1}/cancel`,
        body: params,
      });
    });

    it('passes a refund through untouched', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(CANCELED_PAYMENT);

      const params: CancelPaymentParams = {
        reason: 'Event postponed',
        refund: {
          amount: 2500,
          reason: 'requested_by_customer',
          note: 'Partial refund for the postponed date',
          sendEmail: true,
        },
      };
      await paymentResource.cancel(PAYMENT_ID_1, params);

      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: `/v1/payments/${PAYMENT_ID_1}/cancel`,
        body: {
          reason: 'Event postponed',
          refund: {
            amount: 2500,
            reason: 'requested_by_customer',
            note: 'Partial refund for the postponed date',
            sendEmail: true,
          },
        },
      });
    });

    it('encodes the id in the path', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(CANCELED_PAYMENT);

      await paymentResource.cancel('a/b?c', { reason: 'x' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/payments/a%2Fb%3Fc/cancel',
        body: { reason: 'x' },
      });
    });

    it('throws for a missing payment id without calling the API', async () => {
      const spy = vi.spyOn(client, 'request');

      await expect(paymentResource.cancel('', { reason: 'x' })).rejects.toThrow(
        'Payment ID is required'
      );
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('refund', () => {
    const REFUNDED_PAYMENT: RefundPaymentResponse = {
      data: {
        ...BASE_PAYMENT,
        status: 'partial_refund',
        amountRefunded: 1500,
        lastRefundReason: 'requested_by_customer',
        lastRefundReasonNote: 'Arrived damaged',
      },
    };

    it('POSTs the params as the body with the idempotency key and returns the raw response', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(REFUNDED_PAYMENT);

      const params: RefundParams = {
        amount: 1500,
        reason: 'requested_by_customer',
        note: 'Arrived damaged',
        sendEmail: true,
      };
      const result = await paymentResource.refund(PAYMENT_ID_1, params, {
        idempotencyKey: 'refund-1',
      });

      expect(result).toEqual(REFUNDED_PAYMENT);
      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: `/v1/payments/${PAYMENT_ID_1}/refund`,
        body: params,
        headers: { 'Idempotency-Key': 'refund-1' },
      });
    });

    it('sends no idempotency key when none is given', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(REFUNDED_PAYMENT);

      await paymentResource.refund(PAYMENT_ID_1, { reason: 'duplicate' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: `/v1/payments/${PAYMENT_ID_1}/refund`,
        body: { reason: 'duplicate' },
        headers: { 'Idempotency-Key': undefined },
      });
    });

    it('encodes the id in the path', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(REFUNDED_PAYMENT);

      await paymentResource.refund('a/b?c', { reason: 'duplicate' });

      expect(vi.mocked(client.request).mock.calls[0][0].path).toBe('/v1/payments/a%2Fb%3Fc/refund');
    });

    it('throws for a missing payment id without calling the API', async () => {
      const spy = vi.spyOn(client, 'request');

      await expect(paymentResource.refund('', { reason: 'duplicate' })).rejects.toThrow(
        'Payment ID is required'
      );
      expect(spy).not.toHaveBeenCalled();
    });
  });
});

describe('PaymentResource livemode on the wire', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let paymentResource: PaymentResource;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ data: [], has_more: false, total: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    paymentResource = new PaymentResource(
      new CheckoutPageApiClient({ apiKey: 'k', baseUrl: 'https://api.example.com' })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('puts livemode=false in the query string', async () => {
    await paymentResource.list({ livemode: false });
    await paymentResource.get(PAYMENT_ID_1, { livemode: false });

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/v1/payments/?livemode=false');
    expect(fetchMock.mock.calls[1][0]).toBe(
      `https://api.example.com/v1/payments/${PAYMENT_ID_1}?livemode=false`
    );
  });

  it('leaves livemode off the URL when it is omitted', async () => {
    await paymentResource.list();
    await paymentResource.get(PAYMENT_ID_1);

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.example.com/v1/payments/');
    expect(fetchMock.mock.calls[1][0]).toBe(`https://api.example.com/v1/payments/${PAYMENT_ID_1}`);
  });
});

describe('PaymentResource refund on the wire', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let paymentResource: PaymentResource;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ data: BASE_PAYMENT }),
    });
    vi.stubGlobal('fetch', fetchMock);
    paymentResource = new PaymentResource(
      new CheckoutPageApiClient({ apiKey: 'k', baseUrl: 'https://api.example.com' })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the idempotency key as the Idempotency-Key header', async () => {
    await paymentResource.refund(PAYMENT_ID_1, { reason: 'duplicate' }, { idempotencyKey: 'k-1' });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`https://api.example.com/v1/payments/${PAYMENT_ID_1}/refund`);
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer k',
      'Content-Type': 'application/json',
      'Idempotency-Key': 'k-1',
    });
    expect(JSON.parse(init.body)).toEqual({ reason: 'duplicate' });
  });

  it('sends no Idempotency-Key header without a key', async () => {
    await paymentResource.refund(PAYMENT_ID_1, { reason: 'duplicate' });

    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Idempotency-Key');
  });
});
