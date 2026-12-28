import type { CheckoutPageApiClient } from '../../client';
import type {
  SubscriptionPaymentList,
  SubscriptionPaymentListParams,
  SubscriptionPaymentResponse,
  ReadOptions,
  RefundOptions,
  RefundParams,
  RefundSubscriptionPaymentResponse,
} from '../../types';

export class SubscriptionPaymentResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * Retrieve a single subscription payment by ID — one charge within a
   * subscription's billing cycle, not the subscription itself. For every
   * payment on a subscription, use `list({ subscriptionId })`.
   *
   * @example
   * const { data: payment } = await client.subscriptionPayments.get(paymentId);
   *
   * @example
   * // A test subscription payment
   * const { data: testPayment } = await client.subscriptionPayments.get(paymentId, {
   *   livemode: false,
   * });
   */
  async get(
    subscriptionPaymentId: string,
    options: ReadOptions = {}
  ): Promise<SubscriptionPaymentResponse> {
    if (!subscriptionPaymentId) {
      throw new Error('Subscription payment ID is required');
    }

    return this.client.request<SubscriptionPaymentResponse>({
      method: 'GET',
      path: `/v1/subscription-payments/${subscriptionPaymentId}`,
      query: { livemode: options.livemode?.toString() },
    });
  }

  async list(args: SubscriptionPaymentListParams = {}): Promise<SubscriptionPaymentList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
      subscriptionId: args.subscriptionId,
      customerId: args.customerId,
      pageId: args.pageId,
      paymentStatus: args.paymentStatus,
      paid: args.paid,
      refunded: args.refunded,
      billingReason: args.billingReason,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
      livemode: args.livemode?.toString(),
    };

    return this.client.request<SubscriptionPaymentList>({
      method: 'GET',
      query,
      path: '/v1/subscription-payments/',
    });
  }

  /**
   * Refund one subscription payment in full or in part through Stripe. Leave out `amount` to
   * refund everything still refundable, or refund again to refund the rest in parts. A refund
   * cannot be undone. The subscription keeps running: it is not canceled or paused. Fires the
   * `subscription_payment.refunded` webhook.
   *
   * Throws a `ValidationError` when nothing is left to refund, the amount is more than what is
   * left or the payment was never taken. Throws a `ConflictError` while another refund of the
   * payment is running.
   *
   * @example
   * const { data: payment } = await client.subscriptionPayments.refund(
   *   subscriptionPaymentId,
   *   { amount: 1000, reason: 'duplicate' },
   *   { idempotencyKey: crypto.randomUUID() }
   * );
   */
  async refund(
    subscriptionPaymentId: string,
    params: RefundParams,
    options: RefundOptions = {}
  ): Promise<RefundSubscriptionPaymentResponse> {
    if (!subscriptionPaymentId) {
      throw new Error('Subscription payment ID is required');
    }

    return this.client.request<RefundSubscriptionPaymentResponse>({
      method: 'POST',
      path: `/v1/subscription-payments/${encodeURIComponent(subscriptionPaymentId)}/refund`,
      body: params,
      headers: { 'Idempotency-Key': options.idempotencyKey },
    });
  }
}
