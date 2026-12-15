import type { CheckoutPageApiClient } from '../../client';
import type {
  ArchiveSegmentResponse,
  CreateSegmentParams,
  CreateSegmentResponse,
  DeleteSegmentResponse,
  PreviewSegmentParams,
  PreviewSegmentResponse,
  SegmentList,
  SegmentListParams,
  SegmentResponse,
  UnarchiveSegmentResponse,
  UpdateSegmentParams,
  UpdateSegmentResponse,
} from '../../types';

/**
 * Segments: saved groups of customers, picked by a rule of conditions on tags,
 * purchases, subscriptions, bookings and form submissions. Who is in a segment
 * is worked out live.
 */
export class SegmentResource {
  constructor(private client: CheckoutPageApiClient) {}

  private path(segmentId: string) {
    if (!segmentId) {
      throw new Error('Segment ID is required');
    }

    return `/v1/segments/${encodeURIComponent(segmentId)}`;
  }

  /**
   * List segments, newest first, with how many customers match each one now.
   * Active and archived segments are both listed unless you set `archived`.
   *
   * @example
   * const { data, has_more } = await client.segments.list({ limit: 20 });
   */
  async list(args: SegmentListParams = {}): Promise<SegmentList> {
    const query: Record<string, string | undefined> = {
      archived: args.archived?.toString(),
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<SegmentList>({
      method: 'GET',
      path: '/v1/segments/',
      query,
    });
  }

  /**
   * Create a segment from a name and a rule.
   *
   * @example
   * const { data: segment } = await client.segments.create({
   *   name: 'Members',
   *   rule: { match: 'all', rules: [{ match: 'any', rules: [{ type: 'tag', tag: tagId }] }] },
   * });
   */
  async create(params: CreateSegmentParams): Promise<CreateSegmentResponse> {
    return this.client.request<CreateSegmentResponse>({
      method: 'POST',
      path: '/v1/segments/',
      body: params,
    });
  }

  /** Retrieve a segment, archived or not, with how many customers match it now. */
  async get(segmentId: string): Promise<SegmentResponse> {
    return this.client.request<SegmentResponse>({
      method: 'GET',
      path: this.path(segmentId),
    });
  }

  /** Rename a segment, change its note or replace its rule. Only the fields you send change. */
  async update(segmentId: string, params: UpdateSegmentParams): Promise<UpdateSegmentResponse> {
    return this.client.request<UpdateSegmentResponse>({
      method: 'PATCH',
      path: this.path(segmentId),
      body: params,
    });
  }

  /**
   * Delete a segment that has no bookings, payments or subscriptions made
   * through it. Anything limited to it loses that condition.
   */
  async delete(segmentId: string): Promise<DeleteSegmentResponse> {
    return this.client.request<DeleteSegmentResponse>({
      method: 'DELETE',
      path: this.path(segmentId),
    });
  }

  /**
   * Archive a segment. It keeps its records, but nothing new can be limited
   * to it, and anything limited to it loses that condition.
   */
  async archive(segmentId: string): Promise<ArchiveSegmentResponse> {
    return this.client.request<ArchiveSegmentResponse>({
      method: 'POST',
      path: `${this.path(segmentId)}/archive`,
    });
  }

  /** Unarchive a segment, so new items can be limited to it again. */
  async unarchive(segmentId: string): Promise<UnarchiveSegmentResponse> {
    return this.client.request<UnarchiveSegmentResponse>({
      method: 'POST',
      path: `${this.path(segmentId)}/unarchive`,
    });
  }

  /**
   * Count how many customers a rule would match now, without saving a segment.
   *
   * @example
   * const { data } = await client.segments.preview({ rule });
   * console.log(data.customerCount);
   */
  async preview(params: PreviewSegmentParams): Promise<PreviewSegmentResponse> {
    return this.client.request<PreviewSegmentResponse>({
      method: 'POST',
      path: '/v1/segments/preview',
      body: params,
    });
  }
}
