import type { CheckoutPageApiClient } from '../../client';
import type {
  CreateInvoiceParams,
  CreateInvoiceResponse,
  InvoiceList,
  InvoiceListParams,
  InvoiceResponse,
  ReadOptions,
} from '../../types';

export class InvoiceResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * Create an invoice, record it as a payment and email it to the customer.
   * The email goes out on this call, so it needs a live API key and a connected
   * Stripe account. An invoice with nothing left to pay (a 100% coupon) is
   * recorded as paid.
   *
   * Pass a `clientId` (a 24-character hex id you generate) to make the call safe
   * to retry: the same id returns the existing invoice and sends nothing.
   *
   * @example
   * const { data: invoice } = await client.invoices.create({
   *   customer: { email: 'ada@example.com', name: 'Ada Lovelace' },
   *   currency: 'usd',
   *   lineItems: [{ description: 'Brand strategy workshop', quantity: 1, unitPrice: 180000 }],
   *   dueDate: '2027-01-31',
   * });
   *
   * @example
   * // Invoice an existing customer, safe to retry
   * const { data: invoice } = await client.invoices.create({
   *   clientId: '6650a1f2c3d4e5f6a7b8c9d0',
   *   customer: { id: customerId },
   *   currency: 'usd',
   *   lineItems: [{ description: 'Monthly retainer', quantity: 1, unitPrice: 50000 }],
   *   dueDate: '2027-01-31',
   * });
   */
  async create(params: CreateInvoiceParams): Promise<CreateInvoiceResponse> {
    return this.client.request<CreateInvoiceResponse>({
      method: 'POST',
      path: '/v1/invoices/',
      body: params,
    });
  }

  /**
   * Retrieve a single invoice by ID. The returned `invoiceUrl` is a freshly
   * signed link to the hosted PDF and expires an hour later — re-fetch to
   * mint a new one.
   *
   * @example
   * const { data: invoice } = await client.invoices.get(invoiceId);
   *
   * @example
   * // A test invoice
   * const { data: testInvoice } = await client.invoices.get(invoiceId, { livemode: false });
   */
  async get(id: string, options: ReadOptions = {}): Promise<InvoiceResponse> {
    if (!id) {
      throw new Error('Invoice ID is required');
    }

    return this.client.request<InvoiceResponse>({
      method: 'GET',
      path: `/v1/invoices/${id}`,
      query: { livemode: options.livemode?.toString() },
    });
  }

  async list(args: InvoiceListParams = {}): Promise<InvoiceList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
      search: args.search,
      status: args.status,
      customerId: args.customerId,
      chargeId: args.chargeId,
      poNumber: args.poNumber,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
      livemode: args.livemode?.toString(),
    };

    return this.client.request<InvoiceList>({
      method: 'GET',
      path: '/v1/invoices/',
      query,
    });
  }
}
