import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CustomerResource } from './customers';
import { CheckoutPageApiClient } from '../../client';
import type { Customer, CustomerList, UpdateCustomerResponse } from '../../types';

describe('CustomerResource', () => {
  let client: CheckoutPageApiClient;
  let customerResource: CustomerResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    customerResource = new CustomerResource(client);
  });

  describe('get', () => {
    it('should fetch a customer by id', async () => {
      const mockCustomer: Customer = {
        data: {
          id: '6812fe6e9f39b6760576f01c',
          email: 'test@example.com',
          name: 'Test Customer',
          sellerId: 'seller123',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomer);

      const result = await customerResource.get('6812fe6e9f39b6760576f01c');

      expect(result).toEqual(mockCustomer);
      expect(result.data.id).toBe('6812fe6e9f39b6760576f01c');
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: '/v1/customers/6812fe6e9f39b6760576f01c',
      });
    });

    it('should throw error for missing customer id', async () => {
      await expect(customerResource.get('')).rejects.toThrow('Customer ID is required');
    });

    it('should return customer with optional fields', async () => {
      const mockCustomer: Customer = {
        data: {
          id: '6812fe6e9f39b6760576f01c',
          email: 'test@example.com',
          name: 'Test Customer',
          companyName: 'Test Company',
          phone: '+1234567890',
          billingEmail: 'billing@example.com',
          address: {
            line1: '123 Main St',
            city: 'San Francisco',
            state: 'CA',
            postalCode: '94105',
            country: 'US',
          },
          shipping: {
            name: 'Shipping Name',
            phone: '+0987654321',
            address: {
              line1: '456 Shipping Ave',
              city: 'Los Angeles',
              state: 'CA',
              postalCode: '90001',
              country: 'US',
            },
          },
          taxId: 'tax123',
          taxIdType: 'us_ein',
          sellerId: 'seller123',
          stripeCustomerId: 'cus_123',
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
        },
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomer);

      const result = await customerResource.get('6812fe6e9f39b6760576f01c');

      expect(result).toEqual(mockCustomer);
      expect(result.data.companyName).toBe('Test Company');
      expect(result.data.address?.city).toBe('San Francisco');
      expect(result.data.shipping?.name).toBe('Shipping Name');
    });
  });

  describe('list', () => {
    it('should fetch a list of customers with default parameters', async () => {
      const mockCustomerList: CustomerList = {
        data: [
          {
            id: '6812fe6e9f39b6760576f01c',
            email: 'customer1@example.com',
            name: 'Customer 1',
            sellerId: 'seller123',
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
          },
          {
            id: '6812fe6e9f39b6760576f01d',
            email: 'customer2@example.com',
            name: 'Customer 2',
            sellerId: 'seller123',
            createdAt: '2024-01-02T00:00:00.000Z',
            updatedAt: '2024-01-02T00:00:00.000Z',
          },
        ],
        total: 2,
        has_more: false,
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomerList);

      const result = await customerResource.list({});

      expect(result).toEqual(mockCustomerList);
      expect(result.data).toHaveLength(2);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: undefined,
          limit: undefined,
          starting_after: undefined,
          ending_before: undefined,
        },
        path: '/v1/customers/',
      });
    });

    it('should fetch customers with cursor-based pagination using starting_after', async () => {
      const mockCustomerList: CustomerList = {
        data: [
          {
            id: '6812fe6e9f39b6760576f01c',
            email: 'customer1@example.com',
            name: 'Customer 1',
            sellerId: 'seller123',
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
          },
        ],
        has_more: true,
        total: 100,
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomerList);

      const result = await customerResource.list({
        limit: 10,
        starting_after: '507f1f77bcf86cd799439011',
      });

      expect(result).toEqual(mockCustomerList);
      expect(result.has_more).toBe(true);
      expect(result.total).toBe(100);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: undefined,
          limit: '10',
          starting_after: '507f1f77bcf86cd799439011',
          ending_before: undefined,
        },
        path: '/v1/customers/',
      });
    });

    it('should fetch customers with cursor-based pagination using ending_before', async () => {
      const mockCustomerList: CustomerList = {
        data: [
          {
            id: '6812fe6e9f39b6760576f01c',
            email: 'customer1@example.com',
            name: 'Customer 1',
            sellerId: 'seller123',
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
          },
        ],
        has_more: false,
        total: 100,
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomerList);

      const result = await customerResource.list({
        limit: 10,
        ending_before: '507f1f77bcf86cd799439012',
      });

      expect(result).toEqual(mockCustomerList);
      expect(result.has_more).toBe(false);
      expect(result.total).toBe(100);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: undefined,
          limit: '10',
          starting_after: undefined,
          ending_before: '507f1f77bcf86cd799439012',
        },
        path: '/v1/customers/',
      });
    });

    it('should fetch customers with search parameter', async () => {
      const mockCustomerList: CustomerList = {
        data: [
          {
            id: '6812fe6e9f39b6760576f01a',
            email: 'search@example.com',
            name: 'Searched Customer',
            sellerId: 'seller123',
            createdAt: '2023-12-31T00:00:00.000Z',
            updatedAt: '2023-12-31T00:00:00.000Z',
          },
        ],
        total: 1,
        has_more: false,
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomerList);

      const result = await customerResource.list({
        search: 'search@example.com',
        limit: 10,
      });

      expect(result).toEqual(mockCustomerList);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: 'search@example.com',
          limit: '10',
          starting_after: undefined,
          ending_before: undefined,
        },
        path: '/v1/customers/',
      });
    });

    it('should pass all filters together', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await customerResource.list({
        search: 'search@example.com',
        createdAfter: '2025-01-01T00:00:00Z',
        createdBefore: '2025-01-31T23:59:59Z',
        limit: 10,
        starting_after: '507f1f77bcf86cd799439011',
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: 'search@example.com',
          createdAfter: '2025-01-01T00:00:00Z',
          createdBefore: '2025-01-31T23:59:59Z',
          limit: '10',
          starting_after: '507f1f77bcf86cd799439011',
          ending_before: undefined,
        },
        path: '/v1/customers/',
      });
    });

    it('should return empty list when no customers exist', async () => {
      const mockCustomerList: CustomerList = {
        data: [],
        total: 0,
        has_more: false,
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomerList);

      const result = await customerResource.list({});

      expect(result).toEqual(mockCustomerList);
      expect(result.data).toHaveLength(0);
      expect(result.has_more).toBe(false);
    });

    it('should fetch customers with all optional fields populated', async () => {
      const mockCustomerList: CustomerList = {
        data: [
          {
            id: '6812fe6e9f39b6760576f01c',
            email: 'customer@example.com',
            name: 'Full Customer',
            companyName: 'Test Company',
            phone: '+1234567890',
            billingEmail: 'billing@example.com',
            address: {
              line1: '123 Main St',
              line2: 'Suite 100',
              city: 'San Francisco',
              state: 'CA',
              postalCode: '94105',
              country: 'US',
            },
            shipping: {
              name: 'Shipping Name',
              phone: '+0987654321',
              address: {
                line1: '456 Shipping Ave',
                city: 'Los Angeles',
                state: 'CA',
                postalCode: '90001',
                country: 'US',
              },
            },
            taxId: 'tax123',
            taxIdType: 'us_ein',
            sellerId: 'seller123',
            stripeCustomerId: 'cus_123',
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-02T00:00:00.000Z',
          },
        ],
        total: 1,
        has_more: false,
      };

      vi.spyOn(client, 'request').mockResolvedValue(mockCustomerList);

      const result = await customerResource.list({ limit: 1 });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].companyName).toBe('Test Company');
      expect(result.data[0].address?.line2).toBe('Suite 100');
      expect(result.data[0].shipping?.address?.city).toBe('Los Angeles');
    });

    /**
     * Demonstrates how a consumer drives forward/backward pagination
     * through the SDK: walk forward with `starting_after`, walk back with
     * `ending_before`. The server returns pages newest-first; with
     * `ending_before`, the server is responsible for fetching the page
     * immediately newer than the cursor and returning it in the same
     * newest-first order.
     */
    it('demonstrates a forward and backward pagination flow', async () => {
      const PAGE_1: CustomerList = {
        data: [
          { id: 'c5', email: 'c5@example.com', sellerId: 's', createdAt: '', updatedAt: '' },
          { id: 'c4', email: 'c4@example.com', sellerId: 's', createdAt: '', updatedAt: '' },
        ],
        has_more: true,
        total: 5,
      };
      const PAGE_2: CustomerList = {
        data: [
          { id: 'c3', email: 'c3@example.com', sellerId: 's', createdAt: '', updatedAt: '' },
          { id: 'c2', email: 'c2@example.com', sellerId: 's', createdAt: '', updatedAt: '' },
        ],
        has_more: true,
        total: 5,
      };
      const BACK_TO_PAGE_1: CustomerList = { ...PAGE_1, has_more: false };

      const spy = vi
        .spyOn(client, 'request')
        .mockResolvedValueOnce(PAGE_1)
        .mockResolvedValueOnce(PAGE_2)
        .mockResolvedValueOnce(BACK_TO_PAGE_1);

      await customerResource.list({ limit: 2 });
      await customerResource.list({ limit: 2, starting_after: PAGE_1.data[1].id });
      await customerResource.list({ limit: 2, ending_before: PAGE_2.data[0].id });

      expect(spy.mock.calls[0][0].query).toMatchObject({
        limit: '2',
        starting_after: undefined,
        ending_before: undefined,
      });
      expect(spy.mock.calls[1][0].query).toMatchObject({
        limit: '2',
        starting_after: 'c4',
        ending_before: undefined,
      });
      expect(spy.mock.calls[2][0].query).toMatchObject({
        limit: '2',
        starting_after: undefined,
        ending_before: 'c3',
      });
    });
  });

  describe('update', () => {
    const customerId = '6812fe6e9f39b6760576f01c';
    const mockResponse: UpdateCustomerResponse = {
      data: {
        id: customerId,
        email: 'updated@example.com',
        name: 'Updated Name',
        sellerId: 'seller123',
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-02-01T00:00:00.000Z',
      },
    };

    it('throws when customerId is missing', async () => {
      await expect(customerResource.update('', { name: 'X' })).rejects.toThrow(
        'Customer ID is required',
      );
    });

    it('sends a PATCH to /v1/customers/:id with only the provided fields', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await customerResource.update(customerId, {
        name: 'Updated Name',
        companyName: 'New Co',
      });

      expect(result).toEqual(mockResponse);
      expect(client.request).toHaveBeenCalledWith({
        method: 'PATCH',
        path: `/v1/customers/${customerId}`,
        body: {
          name: 'Updated Name',
          companyName: 'New Co',
        },
      });
    });

    it('omits undefined fields from the request body', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      await customerResource.update(customerId, {
        name: 'Only Name',
        companyName: undefined,
        phone: undefined,
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'PATCH',
        path: `/v1/customers/${customerId}`,
        body: { name: 'Only Name' },
      });
    });

    it('passes nested address and shipping subdocuments through unchanged', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const address = {
        line1: '500 Update Ave',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
        country: 'US',
      };
      const shipping = {
        name: 'Ship-To',
        phone: '+15555550000',
        address: {
          line1: '1 Shipping Way',
          city: 'Seattle',
          state: 'WA',
          postalCode: '98101',
          country: 'US',
        },
      };

      await customerResource.update(customerId, { address, shipping });

      expect(client.request).toHaveBeenCalledWith({
        method: 'PATCH',
        path: `/v1/customers/${customerId}`,
        body: { address, shipping },
      });
    });

    it('sends metadata changes per key, with null deleting a key', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);
      const metadata = [
        { key: 'crm_id', value: 'C-2' },
        { key: 'legacy_id', value: null },
      ];

      await customerResource.update(customerId, { metadata });

      expect(client.request).toHaveBeenCalledWith({
        method: 'PATCH',
        path: `/v1/customers/${customerId}`,
        body: { metadata },
      });
    });

    it('sends metadata: null to delete every key', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      await customerResource.update(customerId, { metadata: null });

      expect(client.request).toHaveBeenCalledWith({
        method: 'PATCH',
        path: `/v1/customers/${customerId}`,
        body: { metadata: null },
      });
    });

    it('sends an empty body when no fields are provided', async () => {
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      await customerResource.update(customerId, {});

      expect(client.request).toHaveBeenCalledWith({
        method: 'PATCH',
        path: `/v1/customers/${customerId}`,
        body: {},
      });
    });
  });

  describe('create', () => {
    it('POSTs every field sent', async () => {
      const response = { data: { id: 'cus_123' } };
      vi.spyOn(client, 'request').mockResolvedValue(response);
      const params = {
        name: 'Erik Lindqvist',
        email: 'erik@example.com',
        phone: '+46701234567',
        companyName: 'Lindqvist AB',
        billingEmail: 'billing@example.com',
        tags: ['Members'],
        metadata: [{ key: 'crm_id', value: 'C-10482' }],
      };

      const result = await customerResource.create(params);

      expect(result).toBe(response);
      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/customers/',
        body: params,
      });
    });
  });

  describe('audience', () => {
    it("GETs the customer's audience", async () => {
      const response = { data: {} };
      vi.spyOn(client, 'request').mockResolvedValue(response);

      const result = await customerResource.audience('cus_123');

      expect(result).toBe(response);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: '/v1/customers/cus_123/audience',
      });
    });

    it('throws without a customer ID', async () => {
      await expect(customerResource.audience('')).rejects.toThrow('Customer ID is required');
    });
  });

  describe('tags', () => {
    it("set PUTs the customer's full list of tag names", async () => {
      const response = { data: {} };
      vi.spyOn(client, 'request').mockResolvedValue(response);

      const result = await customerResource.tags.set('cus_123', { tags: ['VIP', 'Members'] });

      expect(result).toBe(response);
      expect(client.request).toHaveBeenCalledWith({
        method: 'PUT',
        path: '/v1/customers/cus_123/tags',
        body: { tags: ['VIP', 'Members'] },
      });
    });

    it('set throws without a customer ID', async () => {
      await expect(customerResource.tags.set('', { tags: [] })).rejects.toThrow(
        'Customer ID is required'
      );
    });

    it('bulk POSTs the customers and the tags to add and remove', async () => {
      const response = { data: {} };
      vi.spyOn(client, 'request').mockResolvedValue(response);
      const params = {
        customerIds: ['65f4a1c2e4a9f3d2b1c0a9e8'],
        add: ['VIP'],
        remove: ['65f4a1c2e4a9f3d2b1c0a9e9'],
      };

      const result = await customerResource.tags.bulk(params);

      expect(result).toBe(response);
      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/customers/tags',
        body: params,
      });
    });
  });
});
