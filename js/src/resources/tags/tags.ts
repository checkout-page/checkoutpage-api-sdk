import type { CheckoutPageApiClient } from '../../client';
import type {
  CreateTagParams,
  CreateTagResponse,
  DeleteTagResponse,
  TagList,
  TagListParams,
  TagResponse,
  UpdateTagParams,
  UpdateTagResponse,
} from '../../types';

/**
 * Tags: labels you put on customers. Put them on customers with
 * `client.customers.tags`.
 */
export class TagResource {
  constructor(private client: CheckoutPageApiClient) {}

  private path(tagId: string) {
    if (!tagId) {
      throw new Error('Tag ID is required');
    }

    return `/v1/tags/${encodeURIComponent(tagId)}`;
  }

  /**
   * List tags, newest first, with how many customers have each one.
   *
   * @example
   * const { data, has_more } = await client.tags.list({ limit: 50 });
   */
  async list(args: TagListParams = {}): Promise<TagList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<TagList>({
      method: 'GET',
      path: '/v1/tags/',
      query,
    });
  }

  /**
   * Create a tag with a name and an optional note.
   *
   * @example
   * const { data: tag } = await client.tags.create({ name: 'VIP' });
   */
  async create(params: CreateTagParams): Promise<CreateTagResponse> {
    return this.client.request<CreateTagResponse>({
      method: 'POST',
      path: '/v1/tags/',
      body: params,
    });
  }

  /** Retrieve a tag with how many customers have it and the segments that use it. */
  async get(tagId: string): Promise<TagResponse> {
    return this.client.request<TagResponse>({
      method: 'GET',
      path: this.path(tagId),
    });
  }

  /** Rename a tag or change its note. Only the fields you send change. */
  async update(tagId: string, params: UpdateTagParams): Promise<UpdateTagResponse> {
    return this.client.request<UpdateTagResponse>({
      method: 'PATCH',
      path: this.path(tagId),
      body: params,
    });
  }

  /**
   * Delete a tag and take it off every customer. Anything limited to
   * customers with the tag loses that condition.
   */
  async delete(tagId: string): Promise<DeleteTagResponse> {
    return this.client.request<DeleteTagResponse>({
      method: 'DELETE',
      path: this.path(tagId),
    });
  }
}
