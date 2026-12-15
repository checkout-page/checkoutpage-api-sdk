import type { CheckoutPageApiClient } from '../../client';
import type { Account, UpdateAccountParams } from '../../types';

export class AccountResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * Retrieve the seller account the API key belongs to: store slug, display
   * name and logo.
   *
   * The endpoint wraps the account in a `data` envelope (the OpenAPI spec
   * documents the bare object); this unwraps it so callers get the account.
   */
  async get(): Promise<Account> {
    const response = await this.client.request<{ data: Account }>({
      method: 'GET',
      path: '/v1/account/',
    });

    return response.data;
  }

  /**
   * Change the organization's display name or logo and leave the other fields.
   * Send `logoId: null` to remove the logo. The store slug (`name`) never
   * changes. Like `get`, this returns the account itself.
   *
   * @example
   * const account = await client.accounts.update({ displayName: 'Riverside Running Club' });
   */
  async update(params: UpdateAccountParams): Promise<Account> {
    const response = await this.client.request<{ data: Account }>({
      method: 'PATCH',
      path: '/v1/account/',
      body: params,
    });

    return response.data;
  }
}
