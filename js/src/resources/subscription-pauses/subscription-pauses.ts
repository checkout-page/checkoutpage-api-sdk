import type { CheckoutPageApiClient } from '../../client';
import type {
  CancelScheduledSubscriptionPauseParams,
  CancelScheduledSubscriptionPauseResponse,
  CreateSubscriptionPauseParams,
  LatestSubscriptionPauseParams,
  LatestSubscriptionPauseResponse,
  PreviewSubscriptionPauseParams,
  PreviewSubscriptionPauseResponse,
  PreviewSubscriptionResumeParams,
  PreviewSubscriptionResumeResponse,
  ResumeSubscriptionPausesParams,
  ResumeSubscriptionPausesResponse,
  SubscriptionPauseResponse,
} from '../../types';

/**
 * Pause or resume every subscription of a checkout page or product at once.
 * Each call names the checkout page (`pageId`) or the product (`productId`).
 * To pause one subscription, use `client.subscriptions.pause`.
 */
export class SubscriptionPauseResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * See what a pause would do: how many subscriptions would be paused, how
   * many cannot be and why, and the payment dates skipped. Changes nothing.
   *
   * @example
   * const { data } = await client.subscriptionPauses.preview({ pageId, payments: 2 });
   */
  async preview(params: PreviewSubscriptionPauseParams): Promise<PreviewSubscriptionPauseResponse> {
    const query: Record<string, string | number | undefined> = {
      pageId: params.pageId,
      productId: params.productId,
      payments: params.payments,
      startsOn: params.startsOn,
      resumeOn: params.resumeOn,
      timeZone: params.timeZone,
      prices: params.prices?.join(','),
    };

    return this.client.request<PreviewSubscriptionPauseResponse>({
      method: 'GET',
      path: '/v1/subscription-pauses/preview',
      query,
    });
  }

  /**
   * Pause the active subscriptions of a checkout page or product in the
   * background, for a number of payments or between two dates. A `startsOn`
   * after today schedules the pause. Skipped payments are not collected later.
   * Follow its progress with `latest`.
   *
   * @example
   * const { data: pause } = await client.subscriptionPauses.create({ pageId, payments: 1 });
   */
  async create(params: CreateSubscriptionPauseParams): Promise<SubscriptionPauseResponse> {
    return this.client.request<SubscriptionPauseResponse>({
      method: 'POST',
      path: '/v1/subscription-pauses/',
      body: params,
    });
  }

  /**
   * The latest bulk pause or resume of a checkout page or product, with its
   * progress, and the pause waiting for its start day if there is one.
   */
  async latest(params: LatestSubscriptionPauseParams): Promise<LatestSubscriptionPauseResponse> {
    const query: Record<string, string | undefined> = {
      pageId: params.pageId,
      productId: params.productId,
    };

    return this.client.request<LatestSubscriptionPauseResponse>({
      method: 'GET',
      path: '/v1/subscription-pauses/latest',
      query,
    });
  }

  /** Cancel the pause scheduled for a checkout page or product before its start day. */
  async cancelScheduled(
    params: CancelScheduledSubscriptionPauseParams
  ): Promise<CancelScheduledSubscriptionPauseResponse> {
    return this.client.request<CancelScheduledSubscriptionPauseResponse>({
      method: 'POST',
      path: '/v1/subscription-pauses/scheduled/cancel',
      body: params,
    });
  }

  /**
   * See how many paused subscriptions a resume would restart and when they
   * would next pay. Changes nothing.
   */
  async resumePreview(
    params: PreviewSubscriptionResumeParams
  ): Promise<PreviewSubscriptionResumeResponse> {
    const query: Record<string, string | undefined> = {
      pageId: params.pageId,
      productId: params.productId,
      includeIndividual: params.includeIndividual?.toString(),
    };

    return this.client.request<PreviewSubscriptionResumeResponse>({
      method: 'GET',
      path: '/v1/subscription-pauses/resume/preview',
      query,
    });
  }

  /**
   * Resume the paused subscriptions of a checkout page or product in the
   * background. Each pays again on its usual billing date. Subscriptions paused
   * one at a time stay paused unless `includeIndividual` is `true`.
   */
  async resume(params: ResumeSubscriptionPausesParams): Promise<ResumeSubscriptionPausesResponse> {
    return this.client.request<ResumeSubscriptionPausesResponse>({
      method: 'POST',
      path: '/v1/subscription-pauses/resume',
      body: params,
    });
  }
}
