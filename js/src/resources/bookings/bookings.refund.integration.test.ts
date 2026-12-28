import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  CheckoutPageClient,
  createCheckoutPageClient,
  NotFoundError,
  ValidationError,
} from '../../index';
import { loadIntegrationConfig } from '../../test-helpers/integration-config';
import { fakeObjectId, uniqueSuffix } from '../../test-helpers/test-lib';

// No money moves here: the test seller is shared, so these tests only take the paths the API
// refuses before it calls Stripe.
describe('refund integration tests', () => {
  let client: CheckoutPageClient;
  let config: ReturnType<typeof loadIntegrationConfig>;
  let eventId: string | undefined;
  let complimentaryBookingId: string;

  beforeAll(async () => {
    config = loadIntegrationConfig();
    client = createCheckoutPageClient({ apiKey: config.apiKey, baseUrl: config.baseUrl });

    const suffix = uniqueSuffix();
    const { data: event } = await client.events.create({
      name: `SDK Refund Event ${suffix}`,
      title: `SDK Refund Event ${suffix}`,
      eventDetails: {
        type: 'virtual',
        currency: 'usd',
        startDate: '2027-03-01T09:00:00Z',
        endDate: '2027-03-01T17:00:00Z',
        timezone: 'UTC',
      },
      fields: [{ label: 'Email address', element: 'email', type: 'email', required: true }],
      ticketGroups: [
        { name: 'General Admission', ticketTypes: [{ name: 'GA', pricing: 'paid', price: 2500 }] },
      ],
    });
    eventId = event.id;
    const ticketTypeId = event.ticketGroups?.[0]?.ticketTypes?.[0]?.id;
    if (!ticketTypeId) throw new Error('Provisioned event has no ticket type');

    const fieldsResponse = await fetch(`${config.baseUrl}/v1/events/${eventId}/fields`, {
      headers: { Authorization: `Bearer ${config.apiKey}` },
    });
    const fields = (await fieldsResponse.json()) as {
      data: { id: string; reference?: string | null }[];
    };
    const emailFieldId = fields.data.find((field) => field.reference === 'customer_email')?.id;
    if (!emailFieldId) throw new Error('Provisioned event has no email field');

    const { data: booking } = await client.bookings.create({
      eventId,
      tickets: { [ticketTypeId]: 1 },
      fields: [{ fieldId: emailFieldId, value: `sdk-refund-${suffix}@example.com` }],
      complimentary: true,
    });
    complimentaryBookingId = booking.id;
  }, 60_000);

  afterAll(async () => {
    if (!eventId) return;
    try {
      await client.events.delete(eventId);
    } catch {
      // Best-effort cleanup for integration tests.
    }
  });

  it('refuses to refund a complimentary booking, which has no payment', async () => {
    const refund = client.bookings.refund(
      complimentaryBookingId,
      { reason: 'requested_by_customer' },
      { idempotencyKey: `sdk-refund-${uniqueSuffix()}` }
    );

    await expect(refund).rejects.toThrow(ValidationError);
    await expect(refund).rejects.toThrow('This order has no payment to refund');

    const { data: booking } = await client.bookings.get(complimentaryBookingId);
    expect(booking.amountRefunded ?? 0).toBe(0);
  });

  it('refuses a booking id on the payments endpoint', async () => {
    await expect(
      client.payments.refund(complimentaryBookingId, { reason: 'requested_by_customer' })
    ).rejects.toThrow(NotFoundError);
  });

  it('throws NotFoundError for an unknown subscription payment', async () => {
    await expect(
      client.subscriptionPayments.refund(fakeObjectId('missing'), { reason: 'duplicate' })
    ).rejects.toThrow(NotFoundError);
  });

  it('refuses an unknown reason before anything is refunded', async () => {
    await expect(
      client.bookings.refund(complimentaryBookingId, {
        reason: 'changed_mind' as 'duplicate',
      })
    ).rejects.toThrow(ValidationError);
  });
});
