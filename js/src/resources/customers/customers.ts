import type { CheckoutPageApiClient } from '../../client';
import type {
  BulkCustomerTagsParams,
  BulkCustomerTagsResponse,
  CreateCustomerParams,
  CreateCustomerResponse,
  Customer,
  CustomerAudienceResponse,
  CustomerList,
  CustomerListParams,
  SetCustomerTagsParams,
  SetCustomerTagsResponse,
  UpdateCustomerParams,
  UpdateCustomerResponse,
} from '../../types';

/** The tags on customers. Reached as `client.customers.tags`. */
export class CustomerTagsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * Replace a customer's tags with the names you send. A name your account has
   * no tag for yet creates one.
   *
   * @example
   * await client.customers.tags.set(customerId, { tags: ['VIP', 'Members'] });
   */
  async set(customerId: string, params: SetCustomerTagsParams): Promise<SetCustomerTagsResponse> {
    if (!customerId) {
      throw new Error('Customer ID is required');
    }

    return this.client.request<SetCustomerTagsResponse>({
      method: 'PUT',
      path: `/v1/customers/${customerId}/tags`,
      body: params,
    });
  }

  /**
   * Add tags to and remove tags from up to 1,000 customers at once, leaving
   * their other tags as they are. `add` takes tag names, `remove` takes tag IDs.
   * Removals happen first. Sends no webhooks.
   *
   * @example
   * await client.customers.tags.bulk({ customerIds, add: ['VIP'], remove: [lapsedTagId] });
   */
  async bulk(params: BulkCustomerTagsParams): Promise<BulkCustomerTagsResponse> {
    return this.client.request<BulkCustomerTagsResponse>({
      method: 'POST',
      path: '/v1/customers/tags',
      body: params,
    });
  }
}

export class CustomerResource {
  public readonly tags: CustomerTagsResource;

  constructor(private client: CheckoutPageApiClient) {
    this.tags = new CustomerTagsResource(client);
  }

  /**
   * Add a customer to your account. Nothing is sent to them. An email that
   * already belongs to one of your customers is refused with code `EMAIL_TAKEN`.
   *
   * @example
   * const { data: customer } = await client.customers.create({
   *   name: 'Erik Lindqvist',
   *   email: 'erik@example.com',
   *   tags: ['Members'],
   * });
   */
  async create(params: CreateCustomerParams): Promise<CreateCustomerResponse> {
    return this.client.request<CreateCustomerResponse>({
      method: 'POST',
      path: '/v1/customers/',
      body: params,
    });
  }

  /**
   * Where a customer stands in your audience right now: the built-in segments
   * they are in, the segments of yours they match and their tags.
   */
  async audience(customerId: string): Promise<CustomerAudienceResponse> {
    if (!customerId) {
      throw new Error('Customer ID is required');
    }

    return this.client.request<CustomerAudienceResponse>({
      method: 'GET',
      path: `/v1/customers/${customerId}/audience`,
    });
  }

  async get(customerId: string): Promise<Customer> {
    if (!customerId) {
      throw new Error('Customer ID is required');
    }

    return this.client.request<Customer>({
      method: 'GET',
      path: `/v1/customers/${customerId}`,
    });
  }

  async list(args: CustomerListParams = {}): Promise<CustomerList> {
    const query: Record<string, string | undefined> = {
      search: args.search,
      segmentId: args.segmentId,
      tagId: args.tagId,
      relationship: args.relationship,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<CustomerList>({
      method: 'GET',
      query,
      path: '/v1/customers/',
    });
  }

  /**
   * Change a customer's details. Only the fields you send change. `metadata` takes one
   * entry per key to change: a value adds or overwrites the key, `null` deletes it. Send
   * `metadata: null` to delete every key.
   *
   * @example
   * await client.customers.update(customerId, {
   *   metadata: [
   *     { key: 'crm_id', value: 'C-10482' },
   *     { key: 'legacy_id', value: null },
   *   ],
   * });
   */
  async update(
    customerId: string,
    params: UpdateCustomerParams,
  ): Promise<UpdateCustomerResponse> {
    if (!customerId) {
      throw new Error('Customer ID is required');
    }

    const body: Record<string, unknown> = {};

    if (params.name !== undefined) {
      body.name = params.name;
    }
    if (params.companyName !== undefined) {
      body.companyName = params.companyName;
    }
    if (params.email !== undefined) {
      body.email = params.email;
    }
    if (params.phone !== undefined) {
      body.phone = params.phone;
    }
    if (params.billingEmail !== undefined) {
      body.billingEmail = params.billingEmail;
    }
    if (params.address !== undefined) {
      body.address = params.address;
    }
    if (params.shipping !== undefined) {
      body.shipping = params.shipping;
    }
    if (params.metadata !== undefined) {
      body.metadata = params.metadata;
    }

    return this.client.request<UpdateCustomerResponse>({
      method: 'PATCH',
      path: `/v1/customers/${customerId}`,
      body,
    });
  }
}
