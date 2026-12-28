import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BookingResource } from './bookings';
import { CheckoutPageApiClient } from '../../client';
import type {
  BookingList,
  BookingResponse,
  BookingTicket,
  BookingTicketFee,
  CreateBookingParams,
} from '../../types';

const BOOKING_ID_1 = '6812fe6e9f39b6760576f01c';
const BOOKING_ID_2 = '6812fe6e9f39b6760576f01d';
const PAGE_ID = '67fcbdac6a91c25ef2d3534a';
const CUSTOMER_ID = '507f1f77bcf86cd799439010';
const EMAIL_FIELD_ID = '507f1f77bcf86cd799439030';
const NAME_FIELD_ID = '507f1f77bcf86cd799439031';
const PHONE_FIELD_ID = '507f1f77bcf86cd799439032';
const TAX_ID_FIELD_ID = '507f1f77bcf86cd799439033';
const ADDRESS_FIELD_ID = '507f1f77bcf86cd799439034';
const CURSOR_1 = '507f1f77bcf86cd799439011';
const CURSOR_2 = '507f1f77bcf86cd799439012';

const BASE_BOOKING: BookingList['data'][number] = {
  id: BOOKING_ID_1,
  amount: 10000,
  status: 'paid',
  orderId: 'order_123',
  customerEmail: 'customer@example.com',
  customerId: CUSTOMER_ID,
  sellerId: 'seller_123',
  pageId: PAGE_ID,
  currency: 'usd',
  taxBreakdown: [],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

// $10 + $2 fee and $10 + $3 fee, $22 order coupon applying to fees: it spends the $20 of
// prices first, so only ticketFeesAmount (not the line fee totals) shows the $2 off the fees.
const FEE_BOOKING: BookingList['data'][number] = {
  ...BASE_BOOKING,
  id: BOOKING_ID_2,
  amount: 300,
  coupon: { code: 'BOX22', amountOff: 2200, discount: 2200 },
  ticketFeesAmount: 300,
  tickets: [
    {
      name: 'Standard',
      ticketTypeId: '507f1f77bcf86cd799439040',
      quantity: 1,
      price: 1000,
      originalPrice: 1000,
      pricing: 'paid',
      fee: { name: 'Booking fee', amount: 200, totalAmount: 200, display: 'separate' },
    },
    {
      name: 'Premium',
      ticketTypeId: '507f1f77bcf86cd799439041',
      quantity: 1,
      price: 1000,
      originalPrice: 1000,
      pricing: 'paid',
      fee: { name: 'Booking fee', amount: 300, totalAmount: 300, display: 'separate' },
    },
  ],
};

const DEFAULT_QUERY = {
  search: undefined,
  status: undefined,
  orderStatus: undefined,
  pageId: undefined,
  customerId: undefined,
  orderId: undefined,
  couponCode: undefined,
  createdAfter: undefined,
  createdBefore: undefined,
  abandonmentStatus: undefined,
  isComplimentary: undefined,
  archived: undefined,
  livemode: undefined,
  limit: undefined,
  starting_after: undefined,
  ending_before: undefined,
};

describe('BookingResource', () => {
  let client: CheckoutPageApiClient;
  let bookingResource: BookingResource;

  beforeEach(() => {
    client = new CheckoutPageApiClient({ apiKey: 'test_api_key' });
    bookingResource = new BookingResource(client);
  });

  describe('get', () => {
    it('should fetch a booking by id', async () => {
      const mockBooking: BookingResponse = { data: BASE_BOOKING };
      vi.spyOn(client, 'request').mockResolvedValue(mockBooking);

      const result = await bookingResource.get(BOOKING_ID_1);

      expect(result).toEqual(mockBooking);
      expect(result.data.id).toBe(BOOKING_ID_1);
      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/bookings/${BOOKING_ID_1}`,
        query: { livemode: undefined },
      });
    });

    it('should send livemode as a string to read a test-mode booking', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: BASE_BOOKING });

      await bookingResource.get(BOOKING_ID_1, { livemode: false });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/bookings/${BOOKING_ID_1}`,
        query: { livemode: 'false' },
      });
    });

    it('should send no livemode when it is omitted', async () => {
      const spy = vi.spyOn(client, 'request').mockResolvedValue({ data: BASE_BOOKING });

      await bookingResource.get(BOOKING_ID_1);

      expect(spy.mock.calls[0][0].query?.livemode).toBeUndefined();
    });

    it('should return ticketFeesAmount and the fee on each ticket line', async () => {
      const mockBooking: BookingResponse = { data: FEE_BOOKING };
      vi.spyOn(client, 'request').mockResolvedValue(mockBooking);

      const res = await bookingResource.get(BOOKING_ID_2);

      expect(res).toEqual(mockBooking);
      const fee: BookingTicketFee | null | undefined = res.data.tickets?.[0]?.fee;
      const charged: number | null | undefined = res.data.ticketFeesAmount;
      expect(fee).toEqual({
        name: 'Booking fee',
        amount: 200,
        totalAmount: 200,
        display: 'separate',
      });
      expect(res.data.tickets?.[1]?.fee?.totalAmount).toBe(300);
      expect(charged).toBe(300);
    });

    it('should throw error for missing booking id', async () => {
      await expect(bookingResource.get('')).rejects.toThrow('Booking ID is required');
    });
  });

  describe('downloadTicketPdf', () => {
    it('requests the ticket-pdf endpoint via the raw binary path', async () => {
      const bytes = new TextEncoder().encode('%PDF-1.4 fake').buffer;
      vi.spyOn(client, 'requestRaw').mockResolvedValue(bytes);

      const result = await bookingResource.downloadTicketPdf(BOOKING_ID_1);

      expect(client.requestRaw).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/bookings/${BOOKING_ID_1}/ticket-pdf`,
        query: { livemode: undefined },
      });
      expect(result).toBe(bytes);
    });

    it('should send livemode as a string to download a test-mode booking PDF', async () => {
      vi.spyOn(client, 'requestRaw').mockResolvedValue(new ArrayBuffer(0));

      await bookingResource.downloadTicketPdf(BOOKING_ID_1, { livemode: false });

      expect(client.requestRaw).toHaveBeenCalledWith({
        method: 'GET',
        path: `/v1/bookings/${BOOKING_ID_1}/ticket-pdf`,
        query: { livemode: 'false' },
      });
    });

    it('should throw error for missing booking id', async () => {
      await expect(bookingResource.downloadTicketPdf('')).rejects.toThrow('Booking ID is required');
    });
  });

  describe('list', () => {
    it('should call the bookings endpoint with all default query params when called with no args', async () => {
      const mockBookingList: BookingList = { data: [], total: 0, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockBookingList);

      await bookingResource.list();

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: DEFAULT_QUERY,
        path: '/v1/bookings/',
      });
    });

    it('should return the response from the client', async () => {
      const mockBookingList: BookingList = {
        data: [
          BASE_BOOKING,
          { ...BASE_BOOKING, id: BOOKING_ID_2, amount: 15000, status: 'pending' },
        ],
        total: 2,
        has_more: false,
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockBookingList);

      const result = await bookingResource.list();

      expect(result).toEqual(mockBookingList);
      expect(result.data).toHaveLength(2);
    });

    it('should return ticketFeesAmount and ticket line fees on each booking', async () => {
      const noFeeBooking: BookingList['data'][number] = {
        ...BASE_BOOKING,
        amount: 1000,
        ticketFeesAmount: 0,
        tickets: [{ name: 'Plain ticket', quantity: 1, price: 1000, pricing: 'paid' }],
      };
      const mockBookingList: BookingList = {
        data: [FEE_BOOKING, noFeeBooking],
        total: 2,
        has_more: false,
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockBookingList);

      const result = await bookingResource.list();

      expect(result).toEqual(mockBookingList);
      const [withFees, withoutFees] = result.data;
      const lines: BookingTicket[] = withFees.tickets ?? [];
      expect(lines.map((line) => line.fee?.totalAmount)).toEqual([200, 300]);
      expect(withFees.ticketFeesAmount).toBe(300);
      expect(withoutFees.tickets?.[0]).not.toHaveProperty('fee');
      expect(withoutFees.ticketFeesAmount).toBe(0);
    });

    it('should return empty list when no bookings exist', async () => {
      const mockBookingList: BookingList = { data: [], total: 0, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockBookingList);

      const result = await bookingResource.list();

      expect(result.data).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(result.has_more).toBe(false);
    });

    // Pagination

    it('should pass limit as a string', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ limit: 10 });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ limit: '10' }) })
      );
    });

    it('should pass starting_after for cursor pagination', async () => {
      const mockList: BookingList = { data: [BASE_BOOKING], total: 100, has_more: true };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      await bookingResource.list({ limit: 10, starting_after: CURSOR_1 });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, limit: '10', starting_after: CURSOR_1 },
        path: '/v1/bookings/',
      });
    });

    it('should pass ending_before for cursor pagination', async () => {
      const mockList: BookingList = { data: [BASE_BOOKING], total: 100, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      await bookingResource.list({ limit: 10, ending_before: CURSOR_2 });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, limit: '10', ending_before: CURSOR_2 },
        path: '/v1/bookings/',
      });
    });

    /**
     * Demonstrates how a consumer drives forward/backward pagination
     * through the SDK: walk forward with `starting_after`, walk back with
     * `ending_before`. The server returns pages newest-first.
     */
    it('demonstrates a forward and backward pagination flow', async () => {
      const stub = (id: string): BookingList['data'][number] => ({ ...BASE_BOOKING, id });
      const PAGE_1: BookingList = { data: [stub('b5'), stub('b4')], has_more: true, total: 5 };
      const PAGE_2: BookingList = { data: [stub('b3'), stub('b2')], has_more: true, total: 5 };

      const spy = vi
        .spyOn(client, 'request')
        .mockResolvedValueOnce(PAGE_1)
        .mockResolvedValueOnce(PAGE_2)
        .mockResolvedValueOnce({ ...PAGE_1, has_more: false });

      await bookingResource.list({ limit: 2 });
      await bookingResource.list({ limit: 2, starting_after: PAGE_1.data[1].id });
      await bookingResource.list({ limit: 2, ending_before: PAGE_2.data[0].id });

      expect(spy.mock.calls[0][0].query.starting_after).toBeUndefined();
      expect(spy.mock.calls[0][0].query.ending_before).toBeUndefined();
      expect(spy.mock.calls[1][0].query).toMatchObject({ limit: '2', starting_after: 'b4' });
      expect(spy.mock.calls[1][0].query.ending_before).toBeUndefined();
      expect(spy.mock.calls[2][0].query).toMatchObject({ limit: '2', ending_before: 'b3' });
      expect(spy.mock.calls[2][0].query.starting_after).toBeUndefined();
    });

    // Existing filters

    it('should pass search param', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ search: 'searched@example.com' });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.objectContaining({ search: 'searched@example.com' }),
        })
      );
    });

    it('should pass status filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ status: 'paid' });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ status: 'paid' }) })
      );
    });

    it('should pass orderStatus filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ orderStatus: 'canceled' });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ orderStatus: 'canceled' }) })
      );
    });

    it('should pass pageId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ pageId: PAGE_ID });

      expect(client.request).toHaveBeenCalledWith(
        expect.objectContaining({ query: expect.objectContaining({ pageId: PAGE_ID }) })
      );
    });

    // New filters

    it('should pass customerId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ customerId: CUSTOMER_ID });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, customerId: CUSTOMER_ID },
        path: '/v1/bookings/',
      });
    });

    it('should pass orderId filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ orderId: 'ORD-9182' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, orderId: 'ORD-9182' },
        path: '/v1/bookings/',
      });
    });

    it('should pass couponCode filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ couponCode: 'SUMMER20' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, couponCode: 'SUMMER20' },
        path: '/v1/bookings/',
      });
    });

    it('should pass createdAfter filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ createdAfter: '2025-01-01T00:00:00Z' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, createdAfter: '2025-01-01T00:00:00Z' },
        path: '/v1/bookings/',
      });
    });

    it('should pass createdBefore filter', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ createdBefore: '2025-01-31T23:59:59Z' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, createdBefore: '2025-01-31T23:59:59Z' },
        path: '/v1/bookings/',
      });
    });

    it('should pass both createdAfter and createdBefore for a date range', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({
        createdAfter: '2025-01-01T00:00:00Z',
        createdBefore: '2025-01-31T23:59:59Z',
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          ...DEFAULT_QUERY,
          createdAfter: '2025-01-01T00:00:00Z',
          createdBefore: '2025-01-31T23:59:59Z',
        },
        path: '/v1/bookings/',
      });
    });

    it('should pass abandonmentStatus=abandoned', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ abandonmentStatus: 'abandoned' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, abandonmentStatus: 'abandoned' },
        path: '/v1/bookings/',
      });
    });

    it('should pass abandonmentStatus=recovered', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ abandonmentStatus: 'recovered' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, abandonmentStatus: 'recovered' },
        path: '/v1/bookings/',
      });
    });

    it('should pass isComplimentary=true', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ isComplimentary: 'true' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, isComplimentary: 'true' },
        path: '/v1/bookings/',
      });
    });

    it('should pass isComplimentary=false', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ isComplimentary: 'false' });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, isComplimentary: 'false' },
        path: '/v1/bookings/',
      });
    });

    it.each(['true', 'false'] as const)('should pass archived=%s', async (archived) => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ archived });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, archived },
        path: '/v1/bookings/',
      });
    });

    it('should pass livemode false as a string to list test-mode bookings', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ livemode: false });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: { ...DEFAULT_QUERY, livemode: 'false' },
        path: '/v1/bookings/',
      });
    });

    it('should send no livemode when it is omitted from a list', async () => {
      const spy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ status: 'paid' });

      expect(spy.mock.calls[0][0].query?.livemode).toBeUndefined();
    });

    it('should not include productId (payments-only field) in the query', async () => {
      vi.spyOn(client, 'request').mockResolvedValue({ data: [], total: 0, has_more: false });

      await bookingResource.list({ customerId: CUSTOMER_ID });

      const callArgs = vi.mocked(client.request).mock.calls[0][0] as {
        query: Record<string, unknown>;
      };
      expect(callArgs.query).not.toHaveProperty('productId');
    });

    it('should pass all supported filters together', async () => {
      const mockList: BookingList = { data: [BASE_BOOKING], total: 1, has_more: false };
      vi.spyOn(client, 'request').mockResolvedValue(mockList);

      await bookingResource.list({
        search: 'customer@example.com',
        status: 'paid',
        orderStatus: 'active',
        pageId: PAGE_ID,
        customerId: CUSTOMER_ID,
        orderId: 'ORD-9182',
        couponCode: 'SUMMER20',
        createdAfter: '2025-01-01T00:00:00Z',
        createdBefore: '2025-01-31T23:59:59Z',
        abandonmentStatus: 'abandoned',
        isComplimentary: 'false',
        limit: 20,
        starting_after: CURSOR_1,
      });

      expect(client.request).toHaveBeenCalledWith({
        method: 'GET',
        query: {
          search: 'customer@example.com',
          status: 'paid',
          orderStatus: 'active',
          pageId: PAGE_ID,
          customerId: CUSTOMER_ID,
          orderId: 'ORD-9182',
          couponCode: 'SUMMER20',
          createdAfter: '2025-01-01T00:00:00Z',
          createdBefore: '2025-01-31T23:59:59Z',
          abandonmentStatus: 'abandoned',
          isComplimentary: 'false',
          limit: '20',
          starting_after: CURSOR_1,
          ending_before: undefined,
        },
        path: '/v1/bookings/',
      });
    });
  });

  describe('create', () => {
    const TICKET_TYPE_ID = '507f1f77bcf86cd799439020';

    const createParams: CreateBookingParams = {
      eventId: PAGE_ID,
      tickets: { [TICKET_TYPE_ID]: 2 },
      fields: [
        { fieldId: EMAIL_FIELD_ID, value: 'ada@example.com' },
        { fieldId: NAME_FIELD_ID, value: 'Ada Lovelace' },
      ],
      paymentOption: { manualType: 'invoice' },
    };

    it('sends attendees by ticket type and returns them with their tickets and attendee status', async () => {
      const attendees = [
        {
          ticketTypeId: TICKET_TYPE_ID,
          name: 'Grace Hopper',
          email: 'grace@example.com',
          answers: [{ fieldId: '507f1f77bcf86cd799439030', value: 'Vegan' }],
        },
        { ticketTypeId: TICKET_TYPE_ID },
      ];
      const mockResponse: BookingResponse = {
        data: {
          ...BASE_BOOKING,
          status: 'unpaid',
          attendeeStatus: 'missing',
          attendees: [
            {
              position: 1,
              ticketTypeId: TICKET_TYPE_ID,
              ticketId: '507f1f77bcf86cd799439031',
              name: 'Grace Hopper',
              email: 'grace@example.com',
              answers: [
                {
                  fieldId: '507f1f77bcf86cd799439030',
                  label: 'Dietary requirements',
                  reference: 'dietary_requirements',
                  value: 'Vegan',
                },
              ],
            },
          ],
        },
      };
      const requestSpy = vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await bookingResource.create({ ...createParams, attendees });

      expect(requestSpy).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/bookings/',
        body: { ...createParams, attendees },
      });
      expect(result.data.attendeeStatus).toBe('missing');
      expect(result.data.attendees?.[0].ticketId).toBe('507f1f77bcf86cd799439031');
      expect(result.data.attendees?.[0].answers?.[0].reference).toBe('dietary_requirements');
    });

    it('returns a flagged attendee and when the seller reviewed them', async () => {
      const mockResponse: BookingResponse = {
        data: {
          ...BASE_BOOKING,
          attendeeStatus: 'complete',
          attendees: [
            {
              position: 1,
              ticketTypeId: TICKET_TYPE_ID,
              name: 'Priya Shah',
              email: 'priya@gmail.com',
              flagged: true,
              reviewedAt: '2026-11-03T09:00:00.000Z',
            },
          ],
        },
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await bookingResource.create(createParams);

      const [attendee] = result.data.attendees ?? [];
      expect(attendee.flagged).toBe(true);
      expect(attendee.reviewedAt).toBe('2026-11-03T09:00:00.000Z');
    });

    it('POSTs the booking body to /v1/bookings/', async () => {
      const mockResponse: BookingResponse = {
        data: { ...BASE_BOOKING, status: 'unpaid' },
      };
      const requestSpy = vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await bookingResource.create(createParams);

      expect(requestSpy).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/bookings/',
        body: createParams,
      });
      expect(result).toEqual(mockResponse);
    });

    it('sends a multi-select answer as option values', async () => {
      const requestSpy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: { ...BASE_BOOKING, status: 'unpaid' } });
      const params: CreateBookingParams = {
        ...createParams,
        fields: [
          { fieldId: EMAIL_FIELD_ID, value: 'ada@example.com' },
          { fieldId: NAME_FIELD_ID, values: ['google', 'facebook'] },
        ],
      };

      await bookingResource.create(params);

      expect(requestSpy).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/bookings/',
        body: params,
      });
    });

    it('returns the wrapped envelope untouched', async () => {
      const mockResponse: BookingResponse = {
        data: { ...BASE_BOOKING, status: 'unpaid' },
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await bookingResource.create(createParams);

      expect(result.data.status).toBe('unpaid');
      expect(result.data.id).toBe(BOOKING_ID_1);
    });

    // Every property the request schema accepts, forwarded verbatim. The body
    // is passed straight through, so a dropped or renamed key shows up here.
    it('forwards every supported request property without reshaping it', async () => {
      const PWYW_TICKET_TYPE_ID = '507f1f77bcf86cd799439021';
      const CUSTOM_FIELD_ID = '507f1f77bcf86cd799439022';
      const COUPON_ID = '507f1f77bcf86cd799439023';

      const exhaustiveParams: CreateBookingParams = {
        eventId: PAGE_ID,
        tickets: { [TICKET_TYPE_ID]: 2, [PWYW_TICKET_TYPE_ID]: 1 },
        ticketPwywAmounts: { [PWYW_TICKET_TYPE_ID]: 5000 },
        couponId: COUPON_ID,
        queryParameters: { utm_source: 'box-office', utm_campaign: 'phone-sales' },
        fields: [
          { fieldId: EMAIL_FIELD_ID, value: 'ada@example.com' },
          { fieldId: NAME_FIELD_ID, value: 'Ada Lovelace' },
          { fieldId: PHONE_FIELD_ID, value: '+441234567890' },
          { fieldId: CUSTOM_FIELD_ID, value: 'Vegan' },
          { fieldId: TAX_ID_FIELD_ID, value: 'GB123456789', meta: { type: 'gb_vat' } },
          {
            fieldId: ADDRESS_FIELD_ID,
            value: {
              billing: {
                name: 'Ada Lovelace',
                phone: '+441234567890',
                line1: '1 Test Street',
                line2: 'Floor 2',
                city: 'London',
                region: 'Greater London',
                postalCode: 'SW1A 1AA',
                country: 'GB',
              },
              shipping: {
                name: 'Ada Lovelace',
                line1: '2 Other Street',
                city: 'Manchester',
                postalCode: 'M1 1AA',
                country: 'GB',
              },
              sameAsShipping: false,
            },
          },
        ],
        paymentOption: {
          manualType: 'cash_on_delivery',
        },
      };

      const requestSpy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: { ...BASE_BOOKING, status: 'unpaid' } });

      await bookingResource.create(exhaustiveParams);

      const sent = requestSpy.mock.calls[0][0] as { body: CreateBookingParams };
      expect(sent.body).toEqual(exhaustiveParams);

      // Named individually so a silently dropped key fails loudly, rather than
      // relying on toEqual over an object built from the same literal.
      expect(sent.body.eventId).toBe(PAGE_ID);
      expect(sent.body.tickets).toEqual({ [TICKET_TYPE_ID]: 2, [PWYW_TICKET_TYPE_ID]: 1 });
      expect(sent.body.ticketPwywAmounts).toEqual({ [PWYW_TICKET_TYPE_ID]: 5000 });
      expect(sent.body.couponId).toBe(COUPON_ID);
      expect(sent.body.queryParameters).toEqual({
        utm_source: 'box-office',
        utm_campaign: 'phone-sales',
      });
      expect(sent.body.paymentOption).toEqual({ manualType: 'cash_on_delivery' });
      expect(sent.body.fields).toHaveLength(6);
      expect(sent.body.fields[3]).toEqual({ fieldId: CUSTOM_FIELD_ID, value: 'Vegan' });
      expect(sent.body.fields[4].meta).toEqual({ type: 'gb_vat' });
      const addressValue = sent.body.fields[5].value as Record<string, unknown>;
      expect(addressValue.billing).toMatchObject({ line1: '1 Test Street', country: 'GB' });
      expect(addressValue.shipping).toMatchObject({ city: 'Manchester' });
      expect(addressValue.sameAsShipping).toBe(false);
    });

    it('forwards a complimentary booking body without a paymentOption', async () => {
      const complimentaryParams: CreateBookingParams = {
        eventId: PAGE_ID,
        tickets: { [TICKET_TYPE_ID]: 2 },
        fields: [
          { fieldId: EMAIL_FIELD_ID, value: 'ada@example.com' },
          { fieldId: NAME_FIELD_ID, value: 'Ada Lovelace' },
        ],
        complimentary: true,
      };

      const requestSpy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: { ...BASE_BOOKING, status: 'paid' } });

      await bookingResource.create(complimentaryParams);

      expect(requestSpy).toHaveBeenCalledWith({
        method: 'POST',
        path: '/v1/bookings/',
        body: complimentaryParams,
      });

      const sent = requestSpy.mock.calls[0][0] as { body: Record<string, unknown> };
      expect(sent.body.complimentary).toBe(true);
      expect(sent.body).not.toHaveProperty('paymentOption');
    });

    it('returns a complimentary booking response untouched', async () => {
      const mockResponse: BookingResponse = {
        data: {
          ...BASE_BOOKING,
          status: 'paid',
          amount: 0,
          amountPaid: 0,
          amountDue: 0,
          isComplimentary: true,
          complimentaryDiscountAmount: 5000,
        },
      };
      vi.spyOn(client, 'request').mockResolvedValue(mockResponse);

      const result = await bookingResource.create({
        eventId: PAGE_ID,
        tickets: { [TICKET_TYPE_ID]: 2 },
        fields: [{ fieldId: EMAIL_FIELD_ID, value: 'ada@example.com' }],
        complimentary: true,
      });

      expect(result).toEqual(mockResponse);
      expect(result.data.status).toBe('paid');
      expect(result.data.amount).toBe(0);
      expect(result.data.isComplimentary).toBe(true);
      expect(result.data.complimentaryDiscountAmount).toBe(5000);
    });

    it('omits optional properties entirely when not supplied', async () => {
      const requestSpy = vi
        .spyOn(client, 'request')
        .mockResolvedValue({ data: { ...BASE_BOOKING, status: 'unpaid' } });

      await bookingResource.create(createParams);

      const sent = requestSpy.mock.calls[0][0] as { body: Record<string, unknown> };
      expect(sent.body).not.toHaveProperty('couponId');
      expect(sent.body).not.toHaveProperty('ticketPwywAmounts');
      expect(sent.body).not.toHaveProperty('queryParameters');
      expect(sent.body).not.toHaveProperty('complimentary');
    });
  });

  describe('refund', () => {
    const BOOKING_ID = '6812fe6e9f39b6760576f0aa';

    it('POSTs the params as the body with the idempotency key', async () => {
      const refunded = { data: { id: BOOKING_ID, status: 'refunded', amountRefunded: 4500 } };
      vi.spyOn(client, 'request').mockResolvedValue(refunded);

      const result = await bookingResource.refund(
        BOOKING_ID,
        { reason: 'requested_by_customer', note: 'Cannot attend' },
        { idempotencyKey: 'refund-booking-1' }
      );

      expect(result).toEqual(refunded);
      expect(client.request).toHaveBeenCalledWith({
        method: 'POST',
        path: `/v1/bookings/${BOOKING_ID}/refund`,
        body: { reason: 'requested_by_customer', note: 'Cannot attend' },
        headers: { 'Idempotency-Key': 'refund-booking-1' },
      });
    });

    it('throws for a missing booking id without calling the API', async () => {
      const spy = vi.spyOn(client, 'request');

      await expect(bookingResource.refund('', { reason: 'duplicate' })).rejects.toThrow(
        'Booking ID is required'
      );
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
