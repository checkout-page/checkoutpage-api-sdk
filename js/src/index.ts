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
