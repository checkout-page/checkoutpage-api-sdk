import type { CheckoutPageApiClient } from '../../client';
import type {
  CreateDataRecordParams,
  CreateDataRecordResponse,
  DataRecordList,
  DataRecordListParams,
  DataRecordResponse,
  DataTableList,
  DataTableListParams,
  DataTableResponse,
  DeleteDataRecordResponse,
  UpdateDataRecordParams,
  UpdateDataRecordResponse,
} from '../../types';

function tablePath(tableIdOrKey: string) {
  if (!tableIdOrKey) {
    throw new Error('Table ID or key is required');
  }

  return `/v1/data-tables/${encodeURIComponent(tableIdOrKey)}`;
}

function recordPath(tableIdOrKey: string, recordId: string) {
  const base = `${tablePath(tableIdOrKey)}/records`;
  if (!recordId) {
    throw new Error('Record ID is required');
  }

  return `${base}/${encodeURIComponent(recordId)}`;
}

/**
 * The records in a data table. Your API key reads and changes every record,
 * whatever the table's access rules let customers do. Reached as
 * `client.dataTables.records`. Every method takes the table ID or its key.
 */
export class DataTableRecordsResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * List the records of a table, newest first. Filter by the customer who owns
   * them or by when they were created.
   *
   * @example
   * const { data: posts } = await client.dataTables.records.list('posts', { customerId });
   */
  async list(tableIdOrKey: string, args: DataRecordListParams = {}): Promise<DataRecordList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
      customerId: args.customerId,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
    };

    return this.client.request<DataRecordList>({
      method: 'GET',
      path: `${tablePath(tableIdOrKey)}/records`,
      query,
    });
  }

  /** Retrieve one record of a table. */
  async get(tableIdOrKey: string, recordId: string): Promise<DataRecordResponse> {
    return this.client.request<DataRecordResponse>({
      method: 'GET',
      path: recordPath(tableIdOrKey, recordId),
    });
  }

  /**
   * Add a record to a table. Give a `customerId` to make that customer the
   * owner, or leave it out for a record with no customer.
   *
   * @example
   * const { data: post } = await client.dataTables.records.create('posts', {
   *   customerId,
   *   data: { title: 'Hello world', likes: 3 },
   * });
   */
  async create(
    tableIdOrKey: string,
    params: CreateDataRecordParams
  ): Promise<CreateDataRecordResponse> {
    return this.client.request<CreateDataRecordResponse>({
      method: 'POST',
      path: `${tablePath(tableIdOrKey)}/records`,
      body: params,
    });
  }

  /** Change the fields you send and keep the rest. `null` clears a field. */
  async update(
    tableIdOrKey: string,
    recordId: string,
    params: UpdateDataRecordParams
  ): Promise<UpdateDataRecordResponse> {
    return this.client.request<UpdateDataRecordResponse>({
      method: 'PATCH',
      path: recordPath(tableIdOrKey, recordId),
      body: params,
    });
  }

  /** Delete one record for good. */
  async delete(tableIdOrKey: string, recordId: string): Promise<DeleteDataRecordResponse> {
    return this.client.request<DeleteDataRecordResponse>({
      method: 'DELETE',
      path: recordPath(tableIdOrKey, recordId),
    });
  }
}

/**
 * Data tables: records your customers write from your site with the Checkout
 * Page SDK. You create and edit tables in the dashboard. Read and change their
 * records with `client.dataTables.records`.
 */
export class DataTablesResource {
  public readonly records: DataTableRecordsResource;

  constructor(private client: CheckoutPageApiClient) {
    this.records = new DataTableRecordsResource(client);
  }

  /**
   * List your data tables, newest first, with their fields, access rules and
   * record counts. Archived tables are left out.
   *
   * @example
   * const { data: tables } = await client.dataTables.list();
   */
  async list(args: DataTableListParams = {}): Promise<DataTableList> {
    const query: Record<string, string | undefined> = {
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<DataTableList>({
      method: 'GET',
      path: '/v1/data-tables/',
      query,
    });
  }

  /**
   * Retrieve a data table by its ID or its key, with its fields and access rules.
   *
   * @example
   * const { data: table } = await client.dataTables.get('posts');
   */
  async get(tableIdOrKey: string): Promise<DataTableResponse> {
    return this.client.request<DataTableResponse>({
      method: 'GET',
      path: tablePath(tableIdOrKey),
    });
  }
}
