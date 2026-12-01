import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutPageApiClient } from '../../client';
import { ValidationError } from '../../errors';
import { InvoiceResource } from './invoices';

const INVOICE_ID = '6812fe6e9f39b6760576f01c';

describe('InvoiceResource', () => {
  let client: CheckoutPageApiClient;
  let resource: InvoiceResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    resource = new InvoiceResource(client);
  });

  describe('create', () => {
    const params = {
      clientId: '6650a1f2c3d4e5f6a7b8c9d0',
      customer: { email: 'ada@example.com', name: 'Ada Lovelace' },
      currency: 'usd',
      lineItems: [{ description: 'Workshop', quantity: 2, unitPrice: 1500 }],
      dueDate: '2027-01-31',
    };

    it('POSTs the params to /v1/invoices/ and returns the envelope', async () => {
      const mockResponse = { data: { id: INVOICE_ID } } as any;
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await resource.create(params);

      expect(result).toBe(mockResponse);
      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/invoices/',
        body: params,
      });
    });

    it('invoices an existing customer by id', async () => {
      const spy = vi.spyOn(client, 'request').mockResolvedValue({ data: { id: INVOICE_ID } });

      await resource.create({ ...params, customer: { id: INVOICE_ID } });

      expect(spy.mock.calls[0][0].body).toMatchObject({ customer: { id: INVOICE_ID } });
    });

    it('lets a validation error through', async () => {
      vi.spyOn(client, 'request').mockRejectedValue(new ValidationError('dueDate is in the past'));

      await expect(resource.create(params)).rejects.toThrow(ValidationError);
    });
  });

  describe('get', () => {
    it('GETs /v1/invoices/:id and returns the envelope', async () => {
      const mockResponse = { data: { id: INVOICE_ID } } as any;
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await resource.get(INVOICE_ID);

      expect(result).toEqual(mockResponse);
      expect(result.data.id).toBe(INVOICE_ID);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/invoices/${INVOICE_ID}`,
        query: { livemode: undefined },
      });
    });

    it('should send livemode as a string to read a test-mode invoice', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: { id: INVOICE_ID } });

      await resource.get(INVOICE_ID, { livemode: false });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/invoices/${INVOICE_ID}`,
        query: { livemode: 'false' },
      });
    });

    it('should send no livemode when it is omitted', async () => {
      const spy = vi.spyOn(client, 'request').mockResolvedValue({ data: { id: INVOICE_ID } });

      await resource.get(INVOICE_ID);

      expect(spy.mock.calls[0][0].query?.livemode).toBeUndefined();
    });

    it('should throw error for missing invoice id', async () => {
      await expect(resource.get('')).rejects.toThrow('Invoice ID is required');
    });
  });

  describe('list', () => {
    it('GETs /v1/invoices/ with no filters', async () => {
      const mockResponse = { data: [], has_more: false, total: 0 } as any;
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await resource.list();

      expect(result).toEqual(mockResponse);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: '/v1/invoices/',
        query: {
          limit: undefined,
          starting_after: undefined,
          ending_before: undefined,
          search: undefined,
          status: undefined,
          customerId: undefined,
          chargeId: undefined,
          poNumber: undefined,
          createdAfter: undefined,
          createdBefore: undefined,
        },
      });
    });

    it('stringifies limit and forwards every filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({
        data: [],
        has_more: false,
        total: 0,
      } as any);

      await resource.list({
        limit: 25,
        starting_after: '507f1f77bcf86cd799439013',
        ending_before: '507f1f77bcf86cd799439014',
        search: 'jane@example.com',
        status: 'paid',
        customerId: '507f1f77bcf86cd799439011',
        chargeId: '507f1f77bcf86cd799439012',
        poNumber: 'PO-1',
        createdAfter: '2026-01-01T00:00:00Z',
        createdBefore: '2026-12-31T23:59:59Z',
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: '/v1/invoices/',
        query: {
          limit: '25',
          starting_after: '507f1f77bcf86cd799439013',
          ending_before: '507f1f77bcf86cd799439014',
          search: 'jane@example.com',
          status: 'paid',
          customerId: '507f1f77bcf86cd799439011',
          chargeId: '507f1f77bcf86cd799439012',
          poNumber: 'PO-1',
          createdAfter: '2026-01-01T00:00:00Z',
          createdBefore: '2026-12-31T23:59:59Z',
        },
      });
    });

    it('returns the wrapped envelope verbatim (data + has_more + total)', async () => {
      const payload = {
        data: [{ id: 'inv_1' }, { id: 'inv_2' }],
        has_more: true,
        total: 42,
      } as any;
      vi.spyOn(client, 'request').mockResolvedValue(payload);

      const result = await resource.list();

      expect(result).toBe(payload);
      expect(result.data).toHaveLength(2);
      expect(result.has_more).toBe(true);
      expect(result.total).toBe(42);
    });

    it('should pass livemode false as a string to list test-mode invoices', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await resource.list({ livemode: false });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: '/v1/invoices/',
        query: expect.objectContaining({ livemode: 'false' }),
      });
    });

    it('should send no livemode when it is omitted from a list', async () => {
      const spy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: [], total: 0, has_more: false });

      await resource.list({ limit: 5 });

      expect(spy.mock.calls[0][0].query?.livemode).toBeUndefined();
    });
  });
});
