import type { CheckoutPageApiClient } from '../../client';
import type {
  PauseSubscriptionParams,
  PauseSubscriptionResponse,
  ReadOptions,
  ResumeSubscriptionResponse,
  SubscriptionCancelParams,
  SubscriptionCancelResponse,
  SubscriptionList,
  SubscriptionListParams,
  SubscriptionResponse,
} from '../../types';

export class SubscriptionResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * Retrieve a single subscription by ID.
   *
   * @example
   * const { data: subscription } = await client.subscriptions.get(subscriptionId);
   *
   * @example
   * // A test subscription
   * const { data: testSubscription } = await client.subscriptions.get(subscriptionId, {
   *   livemode: false,
   * });
   */
  async get(subscriptionId: string, options: ReadOptions = {}): Promise<SubscriptionResponse> {
    if (!subscriptionId) {
      throw new Error('Subscription ID is required');
    }

    return this.client.request<SubscriptionResponse>({
      method: 'GET',
      path: `/v1/subscriptions/${subscriptionId}`,
      query: { livemode: options.livemode?.toString() },
    });
  }

  async list(args: SubscriptionListParams = {}): Promise<SubscriptionList> {
    const query: Record<string, string | undefined> = {
      search: args.search,
      pageId: args.pageId,
      storeId: args.storeId,
      customerId: args.customerId,
      orderId: args.orderId,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
      abandonmentStatus: args.abandonmentStatus,
      status: args.status,
      livemode: args.livemode?.toString(),
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<SubscriptionList>({
      method: 'GET',
      query,
      path: '/v1/subscriptions/',
    });
  }

  /**
   * Cancel a subscription. Provide exactly one of `cancelImmediately`,
   * `cancelAtPeriodEnd`, or `cancelAt` — timing is explicit at the API
   * boundary. Enforced both at the type level via the
   * {@link SubscriptionCancelParams} discriminated union and at the server
   * via zod. Cancellation is one-way; a canceled Stripe subscription cannot
   * be un-canceled.
   *
   * @example
   * await client.subscriptions.cancel(id, { cancelImmediately: true });
   * await client.subscriptions.cancel(id, { cancelAtPeriodEnd: true, sendCancellationEmail: true });
   * await client.subscriptions.cancel(id, { cancelAt: '2026-12-31T23:59:59.000Z' });
   */
  async cancel(
    subscriptionId: string,
    params: SubscriptionCancelParams,
  ): Promise<SubscriptionCancelResponse> {
    return this.client.request<SubscriptionCancelResponse>({
      method: 'POST',
      path: `/v1/subscriptions/${subscriptionId}/cancel`,
      body: params,
    });
  }

  /**
   * Pause an active subscription for a number of payments. Those payments are
   * skipped, not collected later, and the subscription resumes by itself on its
   * normal renewal date after them. Payment plans and subscriptions that are
   * overdue, on a free trial, not started yet or set to cancel cannot be paused.
   *
   * @example
   * await client.subscriptions.pause(subscriptionId, { payments: 2, sendCustomerEmail: true });
   */
  async pause(
    subscriptionId: string,
    params: PauseSubscriptionParams
  ): Promise<PauseSubscriptionResponse> {
    if (!subscriptionId) {
      throw new Error('Subscription ID is required');
    }

    return this.client.request<PauseSubscriptionResponse>({
      method: 'POST',
      path: `/v1/subscriptions/${subscriptionId}/pause`,
      body: params,
    });
  }

  /**
   * Resume a paused subscription. Nothing is charged at once: the next payment
   * is taken on the subscription's normal renewal date.
   */
  async resume(subscriptionId: string): Promise<ResumeSubscriptionResponse> {
    if (!subscriptionId) {
      throw new Error('Subscription ID is required');
    }

    return this.client.request<ResumeSubscriptionResponse>({
      method: 'POST',
      path: `/v1/subscriptions/${subscriptionId}/resume`,
    });
  }
}
