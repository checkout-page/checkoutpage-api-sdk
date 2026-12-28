import type { CheckoutPageApiClient } from '../../client';
import type {
  BookingList,
  BookingListParams,
  BookingResponse,
  CreateBookingParams,
  CreateBookingResponse,
  ReadOptions,
  RefundBookingResponse,
  RefundOptions,
  RefundParams,
} from '../../types';

export class BookingResource {
  constructor(private client: CheckoutPageApiClient) {}

  /**
   * Create an event booking without collecting card payment. This is a real
   * booking: tickets are issued, the customer receives a confirmation email
   * with the ticket PDF, live-mode bookings decrement capacity, and booking webhooks fire.
   * There are two ways to settle it. With `paymentOption.manualType` the
   * booking is recorded as `unpaid`, to be settled outside checkout via the
   * chosen manual option; a free booking simply has nothing due. With
   * `complimentary: true` the tickets are issued at no charge: the booking is
   * recorded as `paid` with `amount`, `amountPaid` and `amountDue` of 0 and
   * `isComplimentary: true`, while the ticket lines keep their face value and
   * `complimentaryDiscountAmount` records what they would have cost.
   * `complimentary` is mutually exclusive with `paymentOption` and `couponId`,
   * and one of `paymentOption` or `complimentary` is required.
   *
   * Field entries carry a `fieldId` plus the value. Every required field on
   * the event must be supplied, and a stock event requires name, email and a
   * billing address. The ids come from `GET /v1/events/{eventId}/fields`,
   * which this client does not yet wrap.
   *
   * @example
   * const { data: booking } = await client.bookings.create({
   *   eventId,
   *   tickets: { [ticketTypeId]: 2 },
   *   fields: [
   *     { fieldId: emailFieldId, value: 'ada@example.com' },
   *     { fieldId: nameFieldId, value: 'Ada Lovelace' },
   *   ],
   *   paymentOption: { manualType: 'invoice' },
   * });
   *
   * @example
   * const { data: booking } = await client.bookings.create({
   *   eventId,
   *   tickets: { [ticketTypeId]: 2 },
   *   fields: [{ fieldId: emailFieldId, value: 'ada@example.com' }],
   *   complimentary: true,
   * });
   */
  async create(params: CreateBookingParams): Promise<CreateBookingResponse> {
    return this.client.request<CreateBookingResponse>({
      method: 'POST',
      path: '/v1/bookings/',
      body: params,
    });
  }

  /**
   * Retrieve a single booking by ID. Only event bookings are returned —
   * a checkout charge is a payment, and 404s here.
   *
   * @example
   * const { data: booking } = await client.bookings.get(bookingId);
   *
   * @example
   * // A test booking
   * const { data: testBooking } = await client.bookings.get(bookingId, { livemode: false });
   */
  async get(bookingId: string, options: ReadOptions = {}): Promise<BookingResponse> {
    if (!bookingId) {
      throw new Error('Booking ID is required');
    }

    return this.client.request<BookingResponse>({
      method: 'GET',
      path: `/v1/bookings/${bookingId}`,
      query: { livemode: options.livemode?.toString() },
    });
  }

  /**
   * Download the booking's ticket PDF (every ticket in the booking) as raw
   * bytes. The response reflects the current tickets, so attendee updates
   * appear on the next download. Throws NotFoundError when no PDF exists,
   * e.g. for unpaid or abandoned bookings.
   *
   * @example
   * const pdf = await client.bookings.downloadTicketPdf(bookingId);
   * fs.writeFileSync('tickets.pdf', Buffer.from(pdf));
   *
   * @example
   * // The tickets of a test booking
   * const testPdf = await client.bookings.downloadTicketPdf(bookingId, { livemode: false });
   */
  async downloadTicketPdf(bookingId: string, options: ReadOptions = {}): Promise<ArrayBuffer> {
    if (!bookingId) {
      throw new Error('Booking ID is required');
    }

    return this.client.requestRaw({
      method: 'GET',
      path: `/v1/bookings/${bookingId}/ticket-pdf`,
      query: { livemode: options.livemode?.toString() },
    });
  }

  async list(args: BookingListParams = {}): Promise<BookingList> {
    const query: Record<string, string | undefined> = {
      search: args.search,
      status: args.status,
      orderStatus: args.orderStatus,
      pageId: args.pageId,
      storeId: args.storeId,
      customerId: args.customerId,
      orderId: args.orderId,
      couponCode: args.couponCode,
      createdAfter: args.createdAfter,
      createdBefore: args.createdBefore,
      abandonmentStatus: args.abandonmentStatus,
      isComplimentary: args.isComplimentary,
      archived: args.archived,
      livemode: args.livemode?.toString(),
      limit: args.limit?.toString(),
      starting_after: args.starting_after,
      ending_before: args.ending_before,
    };

    return this.client.request<BookingList>({
      method: 'GET',
      query,
      path: '/v1/bookings/',
    });
  }

  /**
   * Refund an event booking in full or in part through Stripe. Leave out `amount` to refund
   * everything still refundable, or refund again to refund the rest in parts. A refund cannot be
   * undone. The booking and its tickets stay valid. Fires the `booking.refunded` webhook.
   *
   * Throws a `ValidationError` when nothing is left to refund, the amount is more than what is
   * left or there was no card or wallet payment to refund (a complimentary booking, for example).
   * Throws a `ConflictError` while another refund of the booking is running.
   *
   * @example
   * const { data: booking } = await client.bookings.refund(
   *   bookingId,
   *   { reason: 'requested_by_customer', note: 'Cannot attend' },
   *   { idempotencyKey: crypto.randomUUID() }
   * );
   */
  async refund(
    bookingId: string,
    params: RefundParams,
    options: RefundOptions = {}
  ): Promise<RefundBookingResponse> {
    if (!bookingId) {
      throw new Error('Booking ID is required');
    }

    return this.client.request<RefundBookingResponse>({
      method: 'POST',
      path: `/v1/bookings/${encodeURIComponent(bookingId)}/refund`,
      body: params,
      headers: { 'Idempotency-Key': options.idempotencyKey },
    });
  }
}
