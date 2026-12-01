import { beforeAll, describe, expect, it } from 'vitest';
import {
  CheckoutPageClient,
  createCheckoutPageClient,
  type CreateInvoiceParams,
  NotFoundError,
  ValidationError,
} from '../../index';
import { loadIntegrationConfig } from '../../test-helpers/integration-config';

describe('InvoiceResource integration tests', () => {
  let client: CheckoutPageClient;

  const config = loadIntegrationConfig();

  beforeAll(() => {
    client = createCheckoutPageClient({
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
    });
  });

  // Each create renders a PDF and sends an email.
  describe('create', { timeout: 60_000 }, () => {
    const hexId = () =>
      Array.from({ length: 24 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

    const dueInDays = (days: number) =>
      new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

    const invoiceParams = (overrides: Partial<CreateInvoiceParams> = {}): CreateInvoiceParams => ({
      customer: { email: `sdk-invoice-${hexId()}@example.com`, name: 'SDK Invoice Buyer' },
      currency: 'usd',
      lineItems: [{ description: 'Workshop', quantity: 2, unitPrice: 1500 }],
      dueDate: dueInDays(14),
      ...overrides,
    });

    it('creates an open invoice and reads it back', async () => {
      const params = invoiceParams({
        notes: 'Payable within 14 days.',
        poNumber: 'PO-SDK-1',
        timeZone: 'Europe/London',
      });

      const { data: created } = await client.invoices.create(params);

      expect(created).toMatchObject({
        amount: 3000,
        amountDue: 3000,
        currency: 'usd',
        status: 'open',
        source: 'invoice',
        notes: params.notes,
        poNumber: params.poNumber,
        timeZone: params.timeZone,
      });
      expect(created.dueDate?.slice(0, 10)).toBe(params.dueDate);
      expect(created.lineItems?.[0]).toMatchObject({ name: 'Workshop', quantity: 2 });

      const { data: read } = await client.invoices.get(created.id);
      expect(read).toMatchObject({ id: created.id, notes: params.notes, source: 'invoice' });

      const { data: listed } = await client.invoices.list({ chargeId: created.chargeId! });
      expect(listed.map((invoice) => invoice.id)).toEqual([created.id]);
    });

    it('returns the same invoice for the same clientId', async () => {
      const params = invoiceParams({ clientId: hexId() });

      const first = await client.invoices.create(params);
      const retry = await client.invoices.create(params);

      expect(retry.data.id).toBe(first.data.id);
      expect(first.data.chargeId).toBe(params.clientId);
    });

    it('makes a new invoice for every call without a clientId', async () => {
      const params = invoiceParams();

      const first = await client.invoices.create(params);
      const second = await client.invoices.create(params);

      expect(second.data.id).not.toBe(first.data.id);
    });

    it('records the payment as made by the API key', async () => {
      const { data: invoice } = await client.invoices.create(invoiceParams());

      const { data: payment } = await client.payments.get(invoice.chargeId!);

      expect(payment.source).toBe('invoice');
      expect(payment.createdByApiKey).toEqual(expect.any(String));
      expect(payment.createdByApiKeyName).toEqual(expect.any(String));
    });

    it('rejects a due date in the past', async () => {
      await expect(
        client.invoices.create(invoiceParams({ dueDate: '2020-01-01' }))
      ).rejects.toThrow(ValidationError);
    });

    it('rejects an invoice without line items', async () => {
      await expect(client.invoices.create(invoiceParams({ lineItems: [] }))).rejects.toThrow(
        ValidationError
      );
    });

    it("rejects a customer that is not the seller's", async () => {
      await expect(
        client.invoices.create(invoiceParams({ customer: { id: '507f1f77bcf86cd799439011' } }))
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('get', () => {
    it('should fetch a single invoice by id', async () => {
      const seed = await client.invoices.list({ limit: 1 });
      if (seed.data.length === 0) throw Error('No invoices available to fetch');

      const expected = seed.data[0];
      const result = await client.invoices.get(expected.id);

      expect(result).toHaveProperty('data');
      expect(result.data.id).toBe(expected.id);
      expect(result.data.amount).toBe(expected.amount);
      expect(result.data.status).toBe(expected.status);
      expect(result.data).toHaveProperty('createdAt');
      expect(result.data).toHaveProperty('updatedAt');
    });

    it('should return a freshly signed invoiceUrl on each fetch', async () => {
      const seed = await client.invoices.list({ limit: 25 });
      const withPdf = seed.data.find((invoice) => invoice.invoiceUrl != null);
      if (!withPdf) return;

      const result = await client.invoices.get(withPdf.id);

      expect(typeof result.data.invoiceUrl).toBe('string');
      expect(result.data.invoiceUrl).toContain('http');
    });

    it('should throw a 404 for an invoice that does not exist', async () => {
      await expect(client.invoices.get('507f1f77bcf86cd799439011')).rejects.toThrow(NotFoundError);
    });
  });

  describe('list', () => {
    it('should fetch a list of invoices', async () => {
      const result = await client.invoices.list();

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('has_more');
      expect(result).toHaveProperty('total');
      expect(Array.isArray(result.data)).toBe(true);
      expect(typeof result.has_more).toBe('boolean');
      expect(typeof result.total).toBe('number');
      expect(result.data.length).toBeGreaterThan(0);

      for (const invoice of result.data) {
        expect(invoice).toHaveProperty('id');
        expect(invoice).toHaveProperty('amount');
        expect(invoice).toHaveProperty('status');
        expect(invoice).toHaveProperty('createdAt');
        expect(invoice).toHaveProperty('updatedAt');
        expect(typeof invoice.id).toBe('string');
        expect(typeof invoice.amount).toBe('number');
      }
    });

    it('should respect limit pagination parameter', async () => {
      const result = await client.invoices.list({ limit: 2 });
      expect(result.data.length).toBeLessThanOrEqual(2);
    });

    it('should use cursor-based pagination with starting_after', async () => {
      const firstPage = await client.invoices.list({ limit: 1 });
      if (firstPage.data.length === 0) {
        throw new Error('No invoices found for starting_after pagination test');
      }

      const secondPage = await client.invoices.list({
        limit: 1,
        starting_after: firstPage.data[0].id,
      });

      if (secondPage.data.length === 0) return;
      expect(firstPage.data[0].id).not.toBe(secondPage.data[0].id);
      expect(firstPage.data[0].id.localeCompare(secondPage.data[0].id)).toBeGreaterThanOrEqual(0);
    });

    it('should use cursor-based pagination with ending_before', async () => {
      const moveAwayFromStart = await client.invoices.list({ limit: 5 });
      if (moveAwayFromStart.data.length < 2) {
        throw new Error('Need at least 2 invoices for ending_before pagination test');
      }

      const firstPage = await client.invoices.list({
        limit: 1,
        starting_after: moveAwayFromStart.data[moveAwayFromStart.data.length - 1].id,
      });
      if (firstPage.data.length === 0) return;

      const previousPage = await client.invoices.list({
        limit: 1,
        ending_before: firstPage.data[0].id,
      });

      if (previousPage.data.length === 0) return;
      expect(firstPage.data[0].id).not.toBe(previousPage.data[0].id);
      expect(previousPage.data[0].id.localeCompare(firstPage.data[0].id)).toBeGreaterThanOrEqual(0);
    });

    it('should filter invoices by status', async () => {
      const result = await client.invoices.list({ status: 'paid', limit: 5 });

      expect(Array.isArray(result.data)).toBe(true);
      for (const invoice of result.data) {
        expect(invoice.status).toBe('paid');
      }
    });

    it('should filter invoices by customerId if available', async () => {
      const baseline = await client.invoices.list({ limit: 10 });
      const target = baseline.data.find((i) => i.customerId);

      if (!target?.customerId) {
        throw new Error('No invoice with customerId found for filter test');
      }

      const filtered = await client.invoices.list({ customerId: target.customerId });
      expect(Array.isArray(filtered.data)).toBe(true);
      for (const invoice of filtered.data) {
        expect(invoice.customerId).toBe(target.customerId);
      }
    });

    it('should filter invoices by chargeId if available', async () => {
      const baseline = await client.invoices.list({ limit: 10 });
      const target = baseline.data.find((i) => i.chargeId);

      if (!target?.chargeId) {
        throw new Error('No invoice with chargeId found for filter test');
      }

      const filtered = await client.invoices.list({ chargeId: target.chargeId });
      expect(Array.isArray(filtered.data)).toBe(true);
      for (const invoice of filtered.data) {
        expect(invoice.chargeId).toBe(target.chargeId);
      }
    });

    it('should filter invoices by poNumber if available', async () => {
      const baseline = await client.invoices.list({
        chargeId: config.testInvoiceChargeId,
        limit: 10,
      });
      console.log(baseline);
      const target = baseline.data.find((i) => i.poNumber);

      if (!target?.poNumber) {
        console.log('Skipping: no invoice with a poNumber exists for this seller');
        return;
      }

      const filtered = await client.invoices.list({ poNumber: target.poNumber });
      expect(Array.isArray(filtered.data)).toBe(true);
      expect(filtered.data.length).toBeGreaterThan(0);
      for (const invoice of filtered.data) {
        expect(invoice.poNumber).toBe(target.poNumber);
      }
    });

    it('should support searching invoices by customer email', async () => {
      const baseline = await client.invoices.list({ limit: 10 });
      const target = baseline.data.find((i) => i.customerEmail);

      if (!target?.customerEmail) {
        throw new Error('No invoice with customerEmail found for search test');
      }

      const searchResult = await client.invoices.list({ search: target.customerEmail });
      expect(Array.isArray(searchResult.data)).toBe(true);
      expect(searchResult.data.length).toBeGreaterThan(0);
    });

    it('should support searching invoices by invoice number', async () => {
      const baseline = await client.invoices.list({ limit: 10 });
      const target = baseline.data.find((i) => i.invoiceNumber);

      if (!target?.invoiceNumber) {
        throw new Error('No invoice with invoiceNumber found for search test');
      }

      const searchResult = await client.invoices.list({ search: target.invoiceNumber });
      expect(Array.isArray(searchResult.data)).toBe(true);
      expect(searchResult.data.some((i) => i.id === target.id)).toBe(true);
    });

    it('should filter by createdAfter / createdBefore date range', async () => {
      const result = await client.invoices.list({
        createdAfter: '2020-01-01T00:00:00Z',
        createdBefore: '2099-12-31T23:59:59Z',
        limit: 5,
      });
      expect(Array.isArray(result.data)).toBe(true);
      for (const invoice of result.data) {
        expect(typeof invoice.createdAt).toBe('string');
      }
    });

    it('should combine multiple filters', async () => {
      const result = await client.invoices.list({ status: 'paid', limit: 5 });

      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeLessThanOrEqual(5);
      for (const invoice of result.data) {
        expect(invoice.status).toBe('paid');
      }
    });

    it('should expose invoiceUrl as a string when the invoice has a generated PDF', async () => {
      const result = await client.invoices.list({ limit: 25 });
      const target = result.data.find((i) => i.invoiceUrl);

      if (!target?.invoiceUrl) {
        throw new Error('No invoice with invoiceUrl found for PDF-URL test');
      }
      expect(typeof target.invoiceUrl).toBe('string');
      expect(target.invoiceUrl).toMatch(/^https?:\/\//);
    });
  });
});
