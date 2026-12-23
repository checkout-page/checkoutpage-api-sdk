import { CheckoutPageApiClient, CheckoutPageApiClientOptions } from './client';
import { AccountResource } from './resources/accounts/accounts';
import { CustomerResource } from './resources/customers/customers';
import { CouponResource } from './resources/coupons/coupons';
import { PaymentResource } from './resources/payments/payments';
import { SubscriptionResource } from './resources/subscriptions/subscriptions';
import { SubscriptionPaymentResource } from './resources/subscription-payments/subscription-payments';
import { BookingResource } from './resources/bookings/bookings';
import { TicketResource } from './resources/tickets/tickets';
import { ProductResource } from './resources/products/products';
import { FileResource } from './resources/files/files';
import { CheckoutPagesResource } from './resources/checkout-pages/checkout-pages';
import { EventsResource } from './resources/events/events';
import { FormsResource } from './resources/forms/forms';
import { SubmissionResource } from './resources/submissions/submissions';
import { TaxRateResource } from './resources/tax-rates/tax-rates';
import { InvoiceResource } from './resources/invoices/invoices';
import { WebhookResource } from './resources/webhooks/webhooks';
import { ThemeResource } from './resources/themes/themes';
import { SegmentResource } from './resources/segments/segments';
import { TagResource } from './resources/tags/tags';
import { StoresResource } from './resources/stores/stores';
import { SubscriptionPauseResource } from './resources/subscription-pauses/subscription-pauses';
import { DataTablesResource } from './resources/data-tables/data-tables';

export class CheckoutPageClient {
  public readonly accounts: AccountResource;
  public readonly customers: CustomerResource;
  public readonly coupons: CouponResource;
  public readonly payments: PaymentResource;
  public readonly subscriptions: SubscriptionResource;
  public readonly subscriptionPayments: SubscriptionPaymentResource;
  public readonly bookings: BookingResource;
  public readonly tickets: TicketResource;
  public readonly products: ProductResource;
  public readonly files: FileResource;
  public readonly checkoutPages: CheckoutPagesResource;
  public readonly events: EventsResource;
  public readonly forms: FormsResource;
  public readonly submissions: SubmissionResource;
  public readonly taxRates: TaxRateResource;
  public readonly invoices: InvoiceResource;
  public readonly webhooks: WebhookResource;
  public readonly themes: ThemeResource;
  public readonly segments: SegmentResource;
  public readonly tags: TagResource;
  public readonly stores: StoresResource;
  public readonly subscriptionPauses: SubscriptionPauseResource;
  public readonly dataTables: DataTablesResource;
  private readonly client: CheckoutPageApiClient;

  constructor(options: CheckoutPageApiClientOptions) {
    this.client = new CheckoutPageApiClient(options);
    this.accounts = new AccountResource(this.client);
    this.customers = new CustomerResource(this.client);
    this.coupons = new CouponResource(this.client);
    this.payments = new PaymentResource(this.client);
    this.subscriptions = new SubscriptionResource(this.client);
    this.subscriptionPayments = new SubscriptionPaymentResource(this.client);
    this.bookings = new BookingResource(this.client);
    this.tickets = new TicketResource(this.client);
    this.products = new ProductResource(this.client);
    this.files = new FileResource(this.client);
    this.checkoutPages = new CheckoutPagesResource(this.client);
    this.events = new EventsResource(this.client);
    this.forms = new FormsResource(this.client);
    this.submissions = new SubmissionResource(this.client);
    this.taxRates = new TaxRateResource(this.client);
    this.invoices = new InvoiceResource(this.client);
    this.webhooks = new WebhookResource(this.client);
    this.themes = new ThemeResource(this.client);
    this.segments = new SegmentResource(this.client);
    this.tags = new TagResource(this.client);
    this.stores = new StoresResource(this.client);
    this.subscriptionPauses = new SubscriptionPauseResource(this.client);
    this.dataTables = new DataTablesResource(this.client);
  }
}

export const createCheckoutPageClient = (options: CheckoutPageApiClientOptions) => {
  return new CheckoutPageClient(options);
};

// Export types and errors for convenience
export type { CheckoutPageApiClientOptions } from './client';
export type {
  OrderBumpsResource,
  OrderBumpPageResource,
} from './resources/order-bumps/order-bumps';
export type { CustomerTagsResource } from './resources/customers/customers';
export type {
  StoreEventsResource,
  StoreFieldsResource,
  StoreOrderBumpsResource,
  StoreProductsResource,
  StoreSignupsResource,
} from './resources/stores/stores';
export type {
  DataTablesResource,
  DataTableRecordsResource,
} from './resources/data-tables/data-tables';
export type {
  ReadOptions,
  Account,
  AccountLogo,
  Customer,
  Submission,
  SubmissionResponse,
  SubmissionList,
  SubmissionListParams,
  CancelSubmissionParams,
  CancelSubmissionResponse,
  Address,
  Shipping,
  CustomerMetadataEntry,
  Coupon,
  CouponList,
  CouponRule,
  CouponRuleInput,
  Payment,
  PaymentList,
  CancelPaymentParams,
  CancelPaymentResponse,
  PriceSnapshot,
  Booking,
  BookingTicket,
  BookingTicketFee,
  Subscription,
  SubscriptionList,
  SubscriptionPayment,
  SubscriptionPaymentList,
  SubscriptionPaymentListParams,
  ValidateTicketResponse,
  ValidateTicketParams,
  Product,
  ProductData,
  Price,
  PriceInput,
  ProductVariant,
  UpdateProductParams,
  ProductList,
  ProductListParams,
  CreateProductParams,
  CreateProductResponse,
  DeleteProductOptions,
  DeleteProductResponse,
  OrderBump,
  OrderBumpList,
  OrderBumpResponse,
  CreateOrderBumpParams,
  UpdateOrderBumpParams,
  ReorderOrderBumpsParams,
  DeleteOrderBumpResponse,
  Event,
  EventList,
  EventListParams,
  CreateEventParams,
  CreateEventResponse,
  EventResponse,
  UpdateEventParams,
  UpdateEventResponse,
  DeleteEventResponse,
  EventTicketGroup,
  EventTicketGroupList,
  EventTicketGroupResponse,
  CreateEventTicketGroupParams,
  CreateEventTicketGroupResponse,
  UpdateEventTicketGroupParams,
  UpdateEventTicketGroupResponse,
  DeleteEventTicketGroupResponse,
  EventTicketType,
  EventTicketTypeList,
  EventTicketTypeResponse,
  CreateEventTicketTypeParams,
  CreateEventTicketTypeResponse,
  UpdateEventTicketTypeParams,
  UpdateEventTicketTypeResponse,
  DeleteEventTicketTypeResponse,
  EventField,
  EventFieldList,
  CreateEventFieldParams,
  UpdateEventFieldParams,
  EventFieldResponse,
  EventFieldDeleteResponse,
  Form,
  FormList,
  FormListParams,
  CreateFormParams,
  CreateFormResponse,
  FormResponse,
  UpdateFormParams,
  UpdateFormResponse,
  DeleteFormResponse,
  FormField,
  FormFieldList,
  CreateFormFieldParams,
  UpdateFormFieldParams,
  FormFieldDeleteResponse,
  CheckoutPage,
  CheckoutPageList,
  CheckoutPageListParams,
  CreateCheckoutPageParams,
  CreateCheckoutPageResponse,
  CheckoutPageResponse,
  UpdateCheckoutPageParams,
  UpdateCheckoutPageResponse,
  DeleteCheckoutPageResponse,
  FormLayout,
  FormLayoutItem,
  FormLayoutGroup,
  FormLayoutGroupItem,
  CreateFormLayout,
  CreateFormLayoutItem,
  CreateFormLayoutGroup,
  CreateFormLayoutGroupItem,
  CheckoutPageField,
  CheckoutPageFieldList,
  CreateCheckoutPageFieldParams,
  UpdateCheckoutPageFieldParams,
  CheckoutPageFieldDeleteResponse,
  UploadFileResponse,
  UploadFileParams,
  DeleteFileResponse,
  DownloadFileResponse,
  TaxRate,
  TaxRateList,
  TaxRateResponse,
  CreateTaxRateParams,
  UpdateTaxRateParams,
  DeleteTaxRateResponse,
  Invoice,
  InvoiceList,
  InvoiceListParams,
  CreateInvoiceParams,
  CreateInvoiceResponse,
  Webhook,
  WebhookList,
  WebhookListParams,
  CreateWebhookParams,
  CreateWebhookResponse,
  WebhookResponse,
  UpdateWebhookParams,
  UpdateWebhookResponse,
  DeleteWebhookResponse,
  Theme,
  ThemeList,
  ThemeListParams,
  CreateThemeParams,
  CreateThemeResponse,
  ThemeResponse,
  UpdateThemeParams,
  UpdateThemeResponse,
  DeleteThemeResponse,
  UpdateAccountParams,
  CreateCustomerParams,
  CreateCustomerResponse,
  CustomerAudience,
  CustomerAudienceResponse,
  SetCustomerTagsParams,
  SetCustomerTagsResponse,
  BulkCustomerTagsParams,
  BulkCustomerTagsResponse,
  PauseSubscriptionParams,
  PauseSubscriptionResponse,
  ResumeSubscriptionResponse,
  SubscriptionPause,
  SubscriptionPauseResponse,
  CreateSubscriptionPauseParams,
  LatestSubscriptionPauseParams,
  LatestSubscriptionPauseResponse,
  PreviewSubscriptionPauseParams,
  PreviewSubscriptionPauseResponse,
  ResumeSubscriptionPausesParams,
  ResumeSubscriptionPausesResponse,
  PreviewSubscriptionResumeParams,
  PreviewSubscriptionResumeResponse,
  CancelScheduledSubscriptionPauseParams,
  CancelScheduledSubscriptionPauseResponse,
  Segment,
  SegmentList,
  SegmentListParams,
  SegmentRule,
  CreateSegmentParams,
  CreateSegmentResponse,
  SegmentResponse,
  UpdateSegmentParams,
  UpdateSegmentResponse,
  DeleteSegmentResponse,
  ArchiveSegmentResponse,
  UnarchiveSegmentResponse,
  PreviewSegmentParams,
  PreviewSegmentResponse,
  Tag,
  TagList,
  TagListParams,
  CreateTagParams,
  CreateTagResponse,
  TagResponse,
  UpdateTagParams,
  UpdateTagResponse,
  DeleteTagResponse,
  Store,
  StoreResponse,
  CreateStoreResponse,
  UpdateStoreParams,
  UpdateStoreResponse,
  StoreEvent,
  StoreEventList,
  StoreEventListParams,
  AddStoreEventsParams,
  AddStoreEventsResponse,
  RemoveStoreEventResponse,
  StoreProduct,
  StoreProductList,
  StoreProductListParams,
  AddStoreProductsParams,
  AddStoreProductsResponse,
  UpdateStoreProductParams,
  UpdateStoreProductResponse,
  RemoveStoreProductResponse,
  StoreField,
  StoreFieldList,
  StoreFieldResponse,
  CreateStoreFieldParams,
  CreateStoreFieldResponse,
  UpdateStoreFieldParams,
  UpdateStoreFieldResponse,
  StoreFieldDeleteResponse,
  StoreOrderBump,
  StoreOrderBumpList,
  StoreOrderBumpResponse,
  CreateStoreOrderBumpParams,
  UpdateStoreOrderBumpParams,
  UpdateStoreOrderBumpResponse,
  ReorderStoreOrderBumpsParams,
  DeleteStoreOrderBumpResponse,
  StoreSignup,
  StoreSignupList,
  StoreSignupListParams,
  DataTable,
  DataTableList,
  DataTableListParams,
  DataTableResponse,
  DataRecord,
  DataRecordList,
  DataRecordListParams,
  DataRecordResponse,
  CreateDataRecordParams,
  CreateDataRecordResponse,
  UpdateDataRecordParams,
  UpdateDataRecordResponse,
  DeleteDataRecordResponse,
} from './types';
export {
  CheckoutPageError,
  AuthenticationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ValidationError,
  APIError,
} from './errors';
