import type { CheckoutPageApiClient } from '../../client';
import type {
  AddStoreEventsParams,
  AddStoreEventsResponse,
  AddStoreProductsParams,
  AddStoreProductsResponse,
  CreateStoreFieldParams,
  CreateStoreFieldResponse,
  CreateStoreOrderBumpParams,
  CreateStoreResponse,
  DeleteStoreOrderBumpResponse,
  RemoveStoreEventResponse,
  RemoveStoreProductResponse,
  ReorderStoreOrderBumpsParams,
  StoreEventList,
  StoreEventListParams,
  StoreFieldDeleteResponse,
  StoreFieldList,
  StoreFieldResponse,
  StoreOrderBumpList,
  StoreOrderBumpResponse,
  StoreProductList,
  StoreProductListParams,
  StoreResponse,
  StoreSignupList,
  StoreSignupListParams,
  UpdateStoreFieldParams,
  UpdateStoreFieldResponse,
  UpdateStoreOrderBumpParams,
  UpdateStoreOrderBumpResponse,
  UpdateStoreParams,
  UpdateStoreProductParams,
  UpdateStoreProductResponse,
  UpdateStoreResponse,
} from '../../types';

function storePath(storeId: string) {
  if (!storeId) {
    throw new Error('Store ID is required');
  }

  return `/v1/stores/${encodeURIComponent(storeId)}`;
}

function childPath(base: string, id: string, label: string) {
  if (!id) {
    throw new Error(`${label} ID is required`);
  }

  return `${base}/${encodeURIComponent(id)}`;
}

/** The events listed in a store. Reached as `client.stores.events`. */
export class StoreEventsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /** List the events in a store, most recently created first. */
  async list(storeId: string, args: StoreEventListParams = {}): Promise<StoreEventList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<StoreEventList>({
      method: 'GET',
      path: `${storePath(storeId)}/events`,
      query,
    });
  }

  /**
   * Add events to a store and return them. Nothing is added if one of them cannot be.
   *
   * @example
   * await client.stores.events.create(storeId, { eventIds: [eventId] });
   */
  async create(storeId: string, params: AddStoreEventsParams): Promise<AddStoreEventsResponse> {
    return this.client.request<AddStoreEventsResponse>({
      method: 'POST',
      path: `${storePath(storeId)}/events`,
      body: params,
    });
  }

  /** Take an event out of a store. The event itself is kept. */
  async delete(storeId: string, eventId: string): Promise<RemoveStoreEventResponse> {
    return this.client.request<RemoveStoreEventResponse>({
      method: 'DELETE',
      path: childPath(`${storePath(storeId)}/events`, eventId, 'Event'),
    });
  }
}

/** The products listed in a store. Reached as `client.stores.products`. */
export class StoreProductsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /** List the products in a store, in the order the store shows them. */
  async list(storeId: string, args: StoreProductListParams = {}): Promise<StoreProductList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<StoreProductList>({
      method: 'GET',
      path: `${storePath(storeId)}/products`,
      query,
    });
  }

  /**
   * Add products after the ones already in the store and return them. Nothing
   * is added if one of them cannot be.
   *
   * @example
   * await client.stores.products.create(storeId, { productIds: [productId] });
   */
  async create(storeId: string, params: AddStoreProductsParams): Promise<AddStoreProductsResponse> {
    return this.client.request<AddStoreProductsResponse>({
      method: 'POST',
      path: `${storePath(storeId)}/products`,
      body: params,
    });
  }

  /** Move a product in a store or change its address there. */
  async update(
    storeId: string,
    productId: string,
    params: UpdateStoreProductParams
  ): Promise<UpdateStoreProductResponse> {
    return this.client.request<UpdateStoreProductResponse>({
      method: 'PATCH',
      path: childPath(`${storePath(storeId)}/products`, productId, 'Product'),
      body: params,
    });
  }

  /** Take a product out of a store. The product itself is kept. */
  async delete(storeId: string, productId: string): Promise<RemoveStoreProductResponse> {
    return this.client.request<RemoveStoreProductResponse>({
      method: 'DELETE',
      path: childPath(`${storePath(storeId)}/products`, productId, 'Product'),
    });
  }
}

/**
 * The fields customers fill in when they buy a product in a store. Events in
 * the store use their own fields. Reached as `client.stores.fields`.
 */
export class StoreFieldsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /** List the fields of a store, in display order. */
  async list(storeId: string): Promise<StoreFieldList> {
    return this.client.request<StoreFieldList>({
      method: 'GET',
      path: `${storePath(storeId)}/fields`,
    });
  }

  /** Add a field to the checkout of a store. It is shown for every product sold there. */
  async create(storeId: string, params: CreateStoreFieldParams): Promise<CreateStoreFieldResponse> {
    return this.client.request<CreateStoreFieldResponse>({
      method: 'POST',
      path: `${storePath(storeId)}/fields`,
      body: params,
    });
  }

  /** Retrieve one field of a store. */
  async get(storeId: string, fieldId: string): Promise<StoreFieldResponse> {
    return this.client.request<StoreFieldResponse>({
      method: 'GET',
      path: childPath(`${storePath(storeId)}/fields`, fieldId, 'Field'),
    });
  }

  /** Change the properties you send and leave the others. */
  async update(
    storeId: string,
    fieldId: string,
    params: UpdateStoreFieldParams
  ): Promise<UpdateStoreFieldResponse> {
    return this.client.request<UpdateStoreFieldResponse>({
      method: 'PATCH',
      path: childPath(`${storePath(storeId)}/fields`, fieldId, 'Field'),
      body: params,
    });
  }

  /**
   * Delete a field from a store for good. Answers customers already gave are
   * kept. The only email field cannot be deleted.
   */
  async delete(storeId: string, fieldId: string): Promise<StoreFieldDeleteResponse> {
    return this.client.request<StoreFieldDeleteResponse>({
      method: 'DELETE',
      path: childPath(`${storePath(storeId)}/fields`, fieldId, 'Field'),
    });
  }
}

/**
 * Order bumps offered with the products of a store. A bump is addressed by its
 * product ID. Events in the store use their own. Reached as `client.stores.orderBumps`.
 */
export class StoreOrderBumpsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /** List the order bumps of a store in display order, including unavailable ones. */
  async list(storeId: string): Promise<StoreOrderBumpList> {
    return this.client.request<StoreOrderBumpList>({
      method: 'GET',
      path: `${storePath(storeId)}/order-bumps`,
    });
  }

  /**
   * Offer a product as an order bump with the products of a store, or with
   * some of them (`offeredWithProductIds`). It is added last.
   */
  async create(
    storeId: string,
    params: CreateStoreOrderBumpParams
  ): Promise<StoreOrderBumpResponse> {
    return this.client.request<StoreOrderBumpResponse>({
      method: 'POST',
      path: `${storePath(storeId)}/order-bumps`,
      body: params,
    });
  }

  /**
   * Update how an order bump is offered in a store. Only the fields you send
   * change. `showHideLogic` and `offeredWithProductIds` are replaced whole.
   */
  async update(
    storeId: string,
    productId: string,
    params: UpdateStoreOrderBumpParams
  ): Promise<UpdateStoreOrderBumpResponse> {
    return this.client.request<UpdateStoreOrderBumpResponse>({
      method: 'PATCH',
      path: childPath(`${storePath(storeId)}/order-bumps`, productId, 'Product'),
      body: params,
    });
  }

  /** Stop offering the order bump in a store. The product is kept. */
  async delete(storeId: string, productId: string): Promise<DeleteStoreOrderBumpResponse> {
    return this.client.request<DeleteStoreOrderBumpResponse>({
      method: 'DELETE',
      path: childPath(`${storePath(storeId)}/order-bumps`, productId, 'Product'),
    });
  }

  /** Set the display order. `productIds` must list every order bump in the store exactly once. */
  async reorder(
    storeId: string,
    params: ReorderStoreOrderBumpsParams
  ): Promise<StoreOrderBumpList> {
    return this.client.request<StoreOrderBumpList>({
      method: 'POST',
      path: `${storePath(storeId)}/order-bumps/reorder`,
      body: params,
    });
  }
}

/** People who signed up through the form in a store. Reached as `client.stores.signups`. */
export class StoreSignupsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * List sign-ups, newest first, with whether they confirmed their email.
   *
   * @example
   * const { data } = await client.stores.signups.list(storeId, { status: 'confirmed' });
   */
  async list(storeId: string, args: StoreSignupListParams = {}): Promise<StoreSignupList> {
    const query: Record<string, string | undefined> = {
      status: args.status,
      search: args.search,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<StoreSignupList>({
      method: 'GET',
      path: `${storePath(storeId)}/signups`,
      query,
    });
  }
}

/** The seller's store: one page that lists their products and events. */
export class StoresResource {
  public readonly events: StoreEventsResource;
  public readonly products: StoreProductsResource;
  public readonly fields: StoreFieldsResource;
  public readonly orderBumps: StoreOrderBumpsResource;
  public readonly signups: StoreSignupsResource;

  constructor(private client: CheckoutPageApiClient) {
    this.events = new StoreEventsResource(client);
    this.products = new StoreProductsResource(client);
    this.fields = new StoreFieldsResource(client);
    this.orderBumps = new StoreOrderBumpsResource(client);
    this.signups = new StoreSignupsResource(client);
  }

  /**
   * Create the account's store as a draft. Customers cannot open it until you
   * publish it with `update(storeId, { status: 'published' })`. An account has
   * one store at most.
   */
  async create(): Promise<CreateStoreResponse> {
    return this.client.request<CreateStoreResponse>({
      method: 'POST',
      path: '/v1/stores/',
      body: {},
    });
  }

  /** Retrieve a store and its settings. */
  async get(storeId: string): Promise<StoreResponse> {
    return this.client.request<StoreResponse>({
      method: 'GET',
      path: storePath(storeId),
    });
  }

  /**
   * Change the settings you send and leave the others. Set `status` to
   * `published` to publish the store.
   */
  async update(storeId: string, params: UpdateStoreParams): Promise<UpdateStoreResponse> {
    return this.client.request<UpdateStoreResponse>({
      method: 'PATCH',
      path: storePath(storeId),
      body: params,
    });
  }
}
