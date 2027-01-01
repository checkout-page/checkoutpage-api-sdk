# Checkout Page JavaScript SDK

Official JavaScript/TypeScript SDK for the Checkout Page API.

## Installation

```bash
npm install @checkoutpage/sdk
```

Or using pnpm:

```bash
pnpm add @checkoutpage/sdk
```

Or using yarn:

```bash
yarn add @checkoutpage/sdk
```

## Quick Start

```typescript
import { createCheckoutPageClient } from '@checkoutpage/sdk';

const checkoutpage = createCheckoutPageClient({ apiKey: 'YOUR_API_KEY' });

// Get a customer
const customer = await checkoutpage.customers.get('customer_id');
console.log(customer);
```

## Authentication

The SDK requires an API key for authentication. You can obtain your API key from the [Checkout Page Dashboard](https://checkoutpage.com).

```typescript
const checkoutpage = createCheckoutPageClient({
  apiKey: process.env.CHECKOUTPAGE_API_KEY,
});
```

### Custom Base URL

For testing or custom environments, you can override the base URL:

```typescript
const checkoutpage = createCheckoutPageClient({
  apiKey: 'YOUR_API_KEY',
  baseUrl: 'https://custom-api.example.com',
});
```

## Usage

### Account

#### Get the account your API key belongs to

```typescript
const account = await checkoutpage.accounts.get();

console.log(account.name); // 'mystore' — store slug, the default checkout subdomain
console.log(account.displayName); // 'My Store' — shown to customers
console.log(account.logo?.url); // store logo, or null when none is set
```

#### Update the account

Changes the display name or logo shown to customers. Send `logoId: null` to remove the logo.

```typescript
const account = await checkoutpage.accounts.update({ displayName: 'Riverside Running Club' });
```

### Customers

#### Get a customer

```typescript
const customer = await checkoutpage.customers.get('6812fe6e9f39b6760576f01c');
```

#### List customers

```typescript
const results = await checkoutpage.customers.list();
```

Only the customers in a segment, with a tag, or in a built-in segment:

```typescript
const members = await checkoutpage.customers.list({ segmentId: '65f4a1c2e4a9f3d2b1c0a9e8' });
const vips = await checkoutpage.customers.list({ tagId: '65f4a1c2e4a9f3d2b1c0a9e9' });
const subscribers = await checkoutpage.customers.list({ relationship: 'active_subscriber' });
```

#### Create a customer

Nothing is sent to the customer. An email that already belongs to one of your customers is refused with code `EMAIL_TAKEN`.

```typescript
const { data: customer } = await checkoutpage.customers.create({
  name: 'Erik Lindqvist',
  email: 'erik@example.com',
  tags: ['Members'],
  metadata: [{ key: 'crm_id', value: 'C-10482' }],
});
```

#### Update a customer

When a customer changes their email, update it here so their records stay on one customer.

```typescript
await checkoutpage.customers.update(customer.id, { email: 'erik.lindqvist@example.com' });
```

Metadata holds your own key-value pairs, such as an ID from another system. A customer holds up to 50. Send one entry per key to change: a value adds or overwrites the key, `null` deletes it, and keys you leave out stay as they are. Send `metadata: null` to delete every key.

```typescript
await checkoutpage.customers.update(customer.id, {
  metadata: [
    { key: 'crm_id', value: 'C-10483' },
    { key: 'legacy_id', value: null },
  ],
});
```

#### Tag customers

Set every tag on one customer by name. A name you have no tag for yet creates one.

```typescript
await checkoutpage.customers.tags.set(customer.id, { tags: ['Members', 'VIP'] });
```

Add and remove tags on up to 1,000 customers at once. `add` takes tag names and `remove` takes tag IDs.

```typescript
await checkoutpage.customers.tags.bulk({
  customerIds: ['65f4a1c2e4a9f3d2b1c0a9e8', '65f4a1c2e4a9f3d2b1c0a9e7'],
  add: ['VIP'],
  remove: ['65f4a1c2e4a9f3d2b1c0a9e9'],
});
```

#### Get a customer's audience

The built-in segments a customer is in, the segments of yours they match and their tags.

```typescript
const { data: audience } = await checkoutpage.customers.audience(customer.id);

console.log(audience.segments, audience.tags, audience.relationships);
```

### Segments and tags

A segment is a saved group of customers picked by a rule. Customers join and leave it as they buy, subscribe and get tagged. A tag is a label you put on customers.

#### Create a tag

```typescript
const { data: tag } = await checkoutpage.tags.create({ name: 'VIP', note: 'Top spenders' });
```

#### Create a segment

The rule's root is one `all` group holding up to three groups: `any` (customers matching one of its conditions are in), `all` (of those, only customers matching every one) and `none` (leaves out customers matching any one).

```typescript
const rule = {
  match: 'all' as const,
  rules: [
    {
      match: 'any' as const,
      rules: [{ type: 'relationship' as const, relationship: 'active_subscriber' as const }],
    },
    { match: 'none' as const, rules: [{ type: 'tag' as const, tag: tag.id }] },
  ],
};

const { data: preview } = await checkoutpage.segments.preview({ rule });
console.log(preview.customerCount);

const { data: segment } = await checkoutpage.segments.create({
  name: 'Subscribers, not VIP',
  rule,
});
```

#### List, update and archive

Archiving a segment or deleting a tag removes it from anything limited to it. If it was that item's only condition, any logged-in customer can then buy it.

```typescript
const { data: segments } = await checkoutpage.segments.list();
const { data: tags } = await checkoutpage.tags.list();

await checkoutpage.segments.update(segment.id, { name: 'Regular subscribers' });
await checkoutpage.segments.archive(segment.id);
await checkoutpage.tags.delete(tag.id);
```

### Coupons

#### List coupons

```typescript
const results = await checkoutpage.coupons.list();
```

With pagination and filtering:

```typescript
const results = await checkoutpage.coupons.list({
  search: '10off',
  limit: 50,
});
```

With cursor-based pagination:

```typescript
const firstPage = await checkoutpage.coupons.list({ limit: 50 });

const nextPage = await checkoutpage.coupons.list({
  limit: 50,
  starting_after: firstPage.data[firstPage.data.length - 1].id,
});

const previousPage = await checkoutpage.coupons.list({
  limit: 50,
  ending_before: nextPage.data[0].id,
});
```

#### Create coupon

```typescript
const results = await checkoutpage.coupons.create({
  type: 'amount',
  label: 'Spring Sale',
  code: 'SPRING25',
  amountOff: 2500,
  currency: 'usd',
  duration: 'once',
});
```

Without `rules` a coupon discounts the whole order on every checkout page and event. `rules`
limits it, one rule per checkout page or event, combined with OR:

- Checkout pages: `wholeOrder`, `prices` (only when the customer buys one of `priceIds`, and
  only that price is discounted) or `pricesAndBumps` (only when the customer buys one of
  `priceIds` **and** one of `bumpProductIds`, and both are discounted).
- Events: `wholeOrder`, `tickets` or `ticketsAndAddOns`, the same with `ticketTypeIds` and
  add-ons.
- An empty or missing `priceIds`, `ticketTypeIds` or `bumpProductIds` means all of them,
  including ones added later. `priceIds` are the `id`s of the page's main product `prices`, not
  Stripe price ids.

```typescript
const results = await checkoutpage.coupons.create({
  type: 'percent',
  label: 'Monthly plus workbook',
  code: 'BUNDLE20',
  percentOff: 20,
  duration: 'once',
  rules: [
    {
      pageId,
      appliesTo: 'pricesAndBumps',
      priceIds: [monthlyPriceId],
      bumpProductIds: [workbookProductId],
    },
    { pageId: eventId, appliesTo: 'tickets', ticketTypeIds: [vipTicketTypeId] },
  ],
});
```

`pageIds` and `ticketTypeIds` are deprecated in favour of `rules`. They still work, but only
without `rules`, and responses derive them from the rules.

### Subscriptions

#### List subscriptions

```typescript
const results = await checkoutpage.subscriptions.list();
```

With pagination and filtering:

```typescript
const results = await checkoutpage.subscriptions.list({
  search: 'customer@example.com',
  status: 'active',
  pageId: '67fcbdac6a91c25ef2d3534a',
  limit: 50,
});
```

With cursor-based pagination:

```typescript
const firstPage = await checkoutpage.subscriptions.list({ limit: 50 });

const nextPage = await checkoutpage.subscriptions.list({
  limit: 50,
  starting_after: firstPage.data[firstPage.data.length - 1].id,
});

const previousPage = await checkoutpage.subscriptions.list({
  limit: 50,
  ending_before: nextPage.data[0].id,
});
```

#### Pause and resume a subscription

Pausing skips a number of payments. They are not collected later. The subscription resumes by itself on its normal renewal date.

```typescript
await checkoutpage.subscriptions.pause('6812fe6e9f39b6760576f01c', {
  payments: 2,
  sendCustomerEmail: true,
});

await checkoutpage.subscriptions.resume('6812fe6e9f39b6760576f01c');
```

#### Pause every subscription on a checkout page

Pause the subscriptions of a checkout page (`pageId`) or a product (`productId`) at once, for a number of payments or between two dates. Preview it first: nothing changes until you create the pause.

```typescript
const pageId = '67fcbdac6a91c25ef2d3534a';

const { data: preview } = await checkoutpage.subscriptionPauses.preview({
  pageId,
  startsOn: '2027-01-01',
  resumeOn: '2027-03-01',
});
console.log(preview.pausable, preview.skipped);

await checkoutpage.subscriptionPauses.create({
  pageId,
  startsOn: '2027-01-01',
  resumeOn: '2027-03-01',
  sendCustomerEmail: true,
});

const { data: latest } = await checkoutpage.subscriptionPauses.latest({ pageId });
```

A pause with a later `startsOn` is scheduled. Cancel it before it starts with `subscriptionPauses.cancelScheduled({ pageId })`. Resume early with `subscriptionPauses.resume({ pageId })`. See what that would do with `subscriptionPauses.resumePreview({ pageId })`.

### Subscription Payments

Per-payment records for subscriptions — one record per Stripe invoice charge. Use this for billing history, refund inspection, and "when was I charged?" questions.

#### List subscription payments

```typescript
const result = await checkoutpage.subscriptionPayments.list({
  limit: 10,
});
console.log(`Total: ${result.total}, has more: ${result.has_more}`);
```

#### List payments for a single subscription

```typescript
const result = await checkoutpage.subscriptionPayments.list({
  subscriptionId: 'sub_id',
});
```

#### Filter failed/unpaid payments

```typescript
const failed = await checkoutpage.subscriptionPayments.list({
  paymentStatus: 'failed',
});
const unpaid = await checkoutpage.subscriptionPayments.list({ paid: 'false' });
```

#### Refund a subscription payment

```typescript
const { data: payment } = await checkoutpage.subscriptionPayments.refund(
  subscriptionPaymentId,
  { amount: 1000, reason: 'duplicate' },
  { idempotencyKey: crypto.randomUUID() }
);
```

This refunds one payment. The subscription keeps running: it is not canceled or paused. The
options are the same as for `payments.refund`. Refunding fires the `subscription_payment.refunded`
webhook.

### Payments

#### List payments

```typescript
const results = await checkoutpage.payments.list();
```

With cursor-based pagination:

```typescript
const firstPage = await checkoutpage.payments.list({ limit: 50 });

const nextPage = await checkoutpage.payments.list({
  limit: 50,
  starting_after: firstPage.data[firstPage.data.length - 1].id,
});

const previousPage = await checkoutpage.payments.list({
  limit: 50,
  ending_before: firstPage.data[0].id,
});
```

#### Refund a payment

```typescript
const { data: payment } = await checkoutpage.payments.refund(
  paymentId,
  { amount: 1500, reason: 'requested_by_customer', note: 'Arrived damaged', sendEmail: true },
  { idempotencyKey: crypto.randomUUID() }
);

console.log(payment.status, payment.amountRefunded); // 'partial_refund' 1500
```

Leave out `amount` to refund everything still refundable. Refund again to refund the rest in parts.
`reason` is one of `duplicate`, `fraudulent` or `requested_by_customer`. `sendEmail: true` emails
the customer a refund receipt.

A refund cannot be undone. It is a money correction only: the order stays active, stock is not put
back and the buyer keeps access to the order's files. To end the order as well, cancel it.

Pass an `idempotencyKey` and reuse it when you retry after a timeout or network error. If the first
request already refunded, the retry returns the payment instead of refunding twice.

A payment with nothing left to refund, an amount above what is left or no card payment to refund
(a complimentary order, or one paid offline) throws a `ValidationError`. A second refund of the same
payment while one is running throws a `ConflictError`. Refunding fires the `payment.refunded`
webhook.

#### Cancel a payment

```typescript
const { data: payment } = await checkoutpage.payments.cancel(paymentId, {
  reason: 'Customer asked to cancel',
  sendCancellationEmail: true,
});

console.log(payment.orderStatus); // 'canceled'
console.log(payment.canceledReason, payment.canceledAt, payment.canceledByApiKeyName);
```

A cancel is final. It ends the whole order, puts the stock back and removes the buyer's access to
the order's files and license key. It does not move money on its own: pass `refund` to refund the
customer in the same request. The refund runs first, and if it fails the payment is not canceled.

```typescript
await checkoutpage.payments.cancel(paymentId, {
  reason: 'Event postponed',
  refund: { amount: 2500, reason: 'requested_by_customer', sendEmail: true },
});
```

`refund.amount` is in the smallest currency unit and cannot be more than what is still refundable.
A payment that is already canceled, isn't complete yet, or has nothing to refund throws a
`ValidationError`. Booking ids are not payments and throw a `NotFoundError`. Canceling fires the
`payment.canceled` webhook.

```typescript
const { data: canceled } = await checkoutpage.payments.list({ orderStatus: 'canceled' });
```

### Submissions

#### List submissions

```typescript
const { data: submissions } = await checkoutpage.submissions.list({ pageId: formId });

// Only the ones you canceled, or only the ones still active
const canceled = await checkoutpage.submissions.list({ pageId: formId, orderStatus: 'canceled' });
const active = await checkoutpage.submissions.list({ pageId: formId, orderStatus: 'active' });
```

Without `orderStatus` the list returns every submission. Each one carries `orderStatus`
(`active` or `canceled`).

#### Cancel a submission

```typescript
const { data: submission } = await checkoutpage.submissions.cancel(submissionId, {
  reason: 'Duplicate registration',
  sendCancellationEmail: true,
});

console.log(submission.orderStatus); // 'canceled'
```

A cancel is final. A canceled submission no longer counts toward "Prevent duplicate submissions",
and its files leave the customer portal. Canceling it again throws a `ValidationError`. Canceling
fires the `submission.canceled` webhook.

### Bookings

#### List bookings

```typescript
const results = await checkoutpage.bookings.list();
```

#### Filter by status

```typescript
const paidBookings = await checkoutpage.bookings.list({
  status: 'paid',
  limit: 25,
});
```

#### Filter by page

```typescript
const pageBookings = await checkoutpage.bookings.list({
  pageId: '67fcbdac6a91c25ef2d3534a',
});
```

#### Create a booking

`bookings.create` issues a real booking without collecting card payment: tickets
are issued, the customer gets a confirmation email with the ticket PDF, and
booking webhooks fire. Field values are addressed by `fieldId`, and every field
the event marks as required must be supplied.

```typescript
const { data: booking } = await checkoutpage.bookings.create({
  eventId: '67fcbdac6a91c25ef2d3534a',
  tickets: { '65f4a1c2e4a9f3d2b1c0a9e8': 2 },
  fields: [
    { fieldId: '507f1f77bcf86cd799439030', value: 'ada@example.com' },
    { fieldId: '507f1f77bcf86cd799439031', value: 'Ada Lovelace' },
  ],
  paymentOption: { manualType: 'invoice' },
});

console.log(booking.status); // 'unpaid'
console.log(booking.amountDue); // 5000, settled outside checkout
```

#### Create a complimentary booking

There are two ways to settle a booking, and exactly one of them is required.
Pass `paymentOption`, as above, and the booking is recorded as `unpaid` with the
amount as its balance due, settled outside checkout. Pass `complimentary: true`
instead and the tickets are issued at no charge: the booking is recorded as
`paid` with `amount`, `amountPaid` and `amountDue` of 0 and
`isComplimentary: true`, while the ticket lines keep their face value and
`complimentaryDiscountAmount` records what they would have cost. `complimentary`
cannot be combined with `paymentOption` or `couponId`.

```typescript
const { data: booking } = await checkoutpage.bookings.create({
  eventId: '67fcbdac6a91c25ef2d3534a',
  tickets: { '65f4a1c2e4a9f3d2b1c0a9e8': 2 },
  fields: [
    { fieldId: '507f1f77bcf86cd799439030', value: 'ada@example.com' },
    { fieldId: '507f1f77bcf86cd799439031', value: 'Ada Lovelace' },
  ],
  complimentary: true,
});

console.log(booking.status); // 'paid'
console.log(booking.amount); // 0
console.log(booking.complimentaryDiscountAmount); // 5000 (2 x 2500 face value)
```

#### Filter complimentary bookings

```typescript
const complimentary = await checkoutpage.bookings.list({
  isComplimentary: 'true',
});

const paidFor = await checkoutpage.bookings.list({
  isComplimentary: 'false',
});
```

#### Refund a booking

```typescript
const { data: booking } = await checkoutpage.bookings.refund(
  bookingId,
  { reason: 'requested_by_customer', note: 'Cannot attend' },
  { idempotencyKey: crypto.randomUUID() }
);
```

The booking and its tickets stay valid. The options are the same as for `payments.refund`. A
complimentary booking has no payment to refund and throws a `ValidationError`. Refunding fires the
`booking.refunded` webhook.

### Invoices

#### Create and send an invoice

Creates the invoice and emails it to the customer. Needs a live API key and a connected Stripe
account. Amounts are in the smallest currency unit.

```typescript
const { data: invoice } = await checkoutpage.invoices.create({
  clientId: '6650a1f2c3d4e5f6a7b8c9d0', // a 24-character hex id you generate
  customer: { email: 'ada@example.com', name: 'Ada Lovelace' },
  currency: 'usd',
  lineItems: [{ description: 'Brand strategy workshop', quantity: 1, unitPrice: 180000 }],
  dueDate: '2027-01-31',
});
```

Send the same `clientId` again to retry safely. You get the existing invoice back and no second
email goes out. Without a `clientId`, every call creates and sends a new invoice.

#### List invoices

```typescript
const open = await checkoutpage.invoices.list({ status: 'open' });
```

#### Get an invoice

```typescript
const { data: invoice } = await checkoutpage.invoices.get('invoice_id');
```

### Products

#### Get a product

```typescript
const product = await checkoutpage.products.get('product_id');
```

#### List products

```typescript
const products = await checkoutpage.products.list({
  search: 'shirt',
  limit: 20,
});
```

#### Update a product

```typescript
const updated = await checkoutpage.products.update('product_id', {
  title: 'Updated Product Title',
  description: 'Updated description',
  price: 5900, // $59.00 in cents
  stock: 100,
  hasUnlimitedStock: false,
});
```

#### Subscription limits and file access

These settings live on the product, so a product reused across several checkout
pages behaves consistently everywhere.

```typescript
await checkoutpage.products.update('product_id', {
  // Cap each customer to one active subscription for this product
  limitSubscriptions: {
    enabled: true,
    // Also check active subscriptions in Stripe
    limitSubscriptionsStripe: { enabled: true },
  },
  // Let customers keep downloading files after their subscription lapses
  enableFileAccessForInactiveSubscriptions: true,
});
```

Both are also accepted when creating a page, under `productData`:

```typescript
await checkoutpage.checkoutPages.create({
  name: 'Membership',
  productData: {
    title: 'Membership',
    price: { amount: 4900, currency: 'usd', recurring: { interval: 'month' } },
    limitSubscriptions: { enabled: true },
    enableFileAccessForInactiveSubscriptions: true,
  },
});
```

> The page-level `limitSubscriptions`, `limitSubscriptionsStripe`, and
> `enableFileAccessForInactiveSubscriptions` fields are **deprecated**. They are
> still accepted and are applied to the page's product, and page responses still
> report them by mirroring the product — but new integrations should set them
> under `productData` or via `products.update()`.

### Order bumps

An order bump is an extra product offered on a checkout page or event (shown as
an add-on on an event). Create the order bump product once, then offer it on as
many pages as you like.

#### Create an order bump product

Order bump products use a single one-time price, which can have a setup fee or be
pay what you want. Recurring prices and payment plans are refused with a
`ValidationError`.

```typescript
const { data: bump } = await checkoutpage.products.create({
  role: 'orderbump',
  title: 'Gift wrapping',
  price: { amount: 500, currency: 'usd' },
  callToActionText: 'Yes! Add gift wrapping',
  shortDescription: 'Wrapped in recycled paper with a handwritten note.',
});

const bumps = await checkoutpage.products.list({ role: 'orderbump' });
```

#### Offer it on a page

The same methods are on `checkoutpage.events.orderBumps` for events.

```typescript
await checkoutpage.checkoutPages.orderBumps.create('page_id', {
  productId: bump.id,
  preselected: true,
});

const { data: placed } = await checkoutpage.checkoutPages.orderBumps.list('page_id');

await checkoutpage.checkoutPages.orderBumps.update('page_id', bump.id, {
  allowQuantity: true,
});

// List every order bump on the page, once, in the new order
await checkoutpage.checkoutPages.orderBumps.reorder('page_id', {
  productIds: ['other_bump_id', bump.id],
});

// Stops offering it on this page; the product is kept
await checkoutpage.checkoutPages.orderBumps.delete('page_id', bump.id);
```

#### Show it only for some prices

A price rule names prices of the page's product: with `is` the order bump shows
while the chosen price is any of them, and with `is_not` while it is none of them.

```typescript
await checkoutpage.checkoutPages.orderBumps.update('page_id', bump.id, {
  showHideLogic: {
    enabled: true,
    subject: 'price',
    comparison: 'is',
    priceIds: ['standard_price_id', 'deluxe_price_id'],
  },
});
```

#### Delete an order bump product

Only order bump products that have never been bought can be deleted. A product
still offered on a page is refused unless you pass `fromAllPages: true`.

```typescript
await checkoutpage.products.delete(bump.id, { fromAllPages: true });
```

### Stores

A store lists your products and events on one page. An account has one store.

#### Create and publish a store

```typescript
const { data: store } = await checkoutpage.stores.create();

await checkoutpage.stores.update(store.id, { status: 'published', signupEnabled: true });
```

#### Choose what it sells

```typescript
await checkoutpage.stores.products.create(store.id, { productIds: ['67fcbdac6a91c25ef2d3534b'] });
await checkoutpage.stores.events.create(store.id, { eventIds: ['67fcbdac6a91c25ef2d3534c'] });

const { data: products } = await checkoutpage.stores.products.list(store.id);
```

Store checkouts have their own fields (`stores.fields`) and order bumps (`stores.orderBumps`), with the same methods as a checkout page's.

#### List sign-ups

```typescript
const { data: signups } = await checkoutpage.stores.signups.list(store.id, { status: 'confirmed' });
```

Filter payments, bookings and subscriptions to one store with `storeId`:

```typescript
const storeSales = await checkoutpage.payments.list({ storeId: store.id });
```

### Files

#### Upload an image

```typescript
const imageFile = new File([blob], 'product-image.jpg', { type: 'image/jpeg' });

const result = await checkoutpage.files.upload({
  file: imageFile,
  purpose: 'image',
});

console.log('Image uploaded:', result.data.id, result.data.location);
```

#### Upload a file

```typescript
const pdfFile = new File([blob], 'ebook.pdf', { type: 'application/pdf' });

const result = await checkoutpage.files.upload({
  file: pdfFile,
  purpose: 'file',
});

console.log('File uploaded:', result.data.id);
```

### Themes

A theme is a page design you can reuse across checkout pages, events and forms. `list()` returns
your own themes (`scope: 'seller'`) and the built-in ones (`scope: 'global'`), which are read-only.

#### List themes

```typescript
const { data: themes, has_more } = await checkoutpage.themes.list();

const builtIn = await checkoutpage.themes.list({ scope: 'global' });
```

#### Create a theme

```typescript
const { data: theme } = await checkoutpage.themes.create({
  name: 'Brand',
  // Optional: start from a copy of a built-in theme or one of yours
  baseThemeId: builtIn.data[0].id,
  variables: { tokens: { colorPrimary: { light: '#4f46e5' } } },
});
```

`variables` takes the same shape as a page's `themeOverrides`. A copy of a built-in theme does not
follow your store's brand colour, so set `tokens.colorPrimary` if you want it. A name another of
your themes already uses is rejected with a `ConflictError`.

#### Get and update a theme

```typescript
const { data: theme } = await checkoutpage.themes.get(themeId);

const { data: updated } = await checkoutpage.themes.update(themeId, {
  name: 'Brand v2',
  variables: { tokens: { colorPrimary: { light: '#0f766e' }, radius: null } },
});
```

Every page that uses the theme changes too. Keys you leave out keep their value, and `null` resets a
property, or everything under a key. Built-in themes can't be changed: copy one with `baseThemeId`.

#### Use a theme on a page

```typescript
await checkoutpage.checkoutPages.update(pageId, { themeId: theme.id });
```

`events` and `forms` take `themeId` on `create` and `update` too, and page responses include it.
Changing a page's theme replaces the page's own theme settings, including ones set in the
dashboard such as custom CSS, so the page looks like the theme. `themeOverrides` sent in the same
request apply on top, and the page's locale is kept.

#### Delete a theme

```typescript
const { data: deleted } = await checkoutpage.themes.delete(themeId);
```

A theme that any of your pages uses, archived ones included, or that is your store's default theme,
can't be deleted and throws a `ConflictError`. Move those pages to another theme with `themeId`
first.

### Embed and pop-up layout

`embedLayoutType` and `popupLayoutType` set how a checkout page, event or form looks when it is
embedded in a website or opened in a pop-up: `center` (one column) or `double` (two columns).
`null` resets it to `center`.

```typescript
await checkoutpage.checkoutPages.update(pageId, {
  embedLayoutType: 'double',
  popupLayoutType: 'center',
});
```

### Form layout

`formLayout` arranges a page's form, top to bottom: fields, headings, dividers, the discount code
box and groups that put up to 4 items side by side. Checkout pages, events and forms take it on
`create` and `update`, and page responses always include it. On `create`, reference a field by
`fieldKey`, the `key` you gave it in `fields` in the same request.

```typescript
import type { CreateFormLayout } from '@checkoutpage/sdk';

const formLayout: CreateFormLayout = [
  { type: 'heading', id: 'your-details', text: 'Your details', level: 'heading' },
  {
    type: 'group',
    id: 'name-row',
    columns: 2,
    items: [
      { type: 'field', fieldKey: 'first-name' },
      { type: 'field', fieldKey: 'last-name' },
    ],
  },
  { type: 'divider', id: 'divider-1' },
  { type: 'discount-code' },
];

const { data: page } = await checkoutpage.checkoutPages.create({
  name: 'Workshop',
  productData: { title: 'Workshop', price: { amount: 4900, currency: 'usd' } },
  fields: [
    { label: 'Email', element: 'email', type: 'email', required: true },
    { key: 'first-name', element: 'text', label: 'First name' },
    { key: 'last-name', element: 'text', label: 'Last name' },
  ],
  showCouponCodeField: true,
  formLayout,
});
```

Responses and `update` reference fields by `fieldId` (the `FormLayout` type). `update` replaces the
whole layout, so read `page.formLayout`, change it and send it back. Fields the layout leaves out
are added after it. A `fieldKey` that matches no field, a field id that is not on the page, or a
`discount-code` item on a form, throws a `ValidationError`. The `discount-code` item only places
the box: `showCouponCodeField` switches it on, and a saved placement is returned while the box is
off too. More item types may be added later: skip any type you do not recognise when reading, and
send it back as you received it when updating.

### Webhooks

#### List webhook endpoints

```typescript
const { data: webhooks, has_more } = await checkoutpage.webhooks.list();
```

#### Filter by event and status

```typescript
const active = await checkoutpage.webhooks.list({
  event: 'payment.paid',
  status: 'active',
  limit: 25,
});
```

#### Create a webhook endpoint

```typescript
const { data: webhook } = await checkoutpage.webhooks.create({
  name: 'CRM sync',
  url: 'https://example.com/hooks/checkoutpage',
  events: ['payment.paid', 'subscription.created'],
  customHeaders: { Authorization: 'Bearer receiver-token' },
});

saveSecret(webhook.secret);
```

> The `url` must use **https** — an `http` URL is rejected with a `ValidationError`,
> and a URL already registered on the account is rejected with a `ConflictError`.

Subscribe to `payment.canceled`, `booking.canceled` and `submission.canceled` to hear about
cancels, whether they come from the dashboard or the API. The payload carries the canceled
record under `data.payment`, `data.booking` or `data.submission`.

> The create response is the **only** place the signing `secret` is ever returned.
> It is not included in `list()` or `get()` responses and cannot be retrieved later, so store
> it when you create the endpoint. Omit `secret` to have one generated for you.

#### Get a webhook endpoint

```typescript
const { data: webhook } = await checkoutpage.webhooks.get(webhookId);

console.log(webhook.status, webhook.deliveryCount, webhook.lastFailureAt);
```

The signing `secret` is not included.

#### Update a webhook endpoint

```typescript
const { data: updated } = await checkoutpage.webhooks.update(webhookId, {
  url: 'https://example.com/hooks/checkoutpage-v2',
  events: ['payment.paid', 'checkout_page.updated', 'product.updated'],
});

// Pause deliveries without deleting the endpoint, then resume them
await checkoutpage.webhooks.update(webhookId, { status: 'inactive' });
await checkoutpage.webhooks.update(webhookId, { status: 'active' });
```

Only the fields you send change. `events` and `customHeaders` replace the existing values rather
than merging with them. A new `url` must use https and must not already be registered on another of
your webhooks (`ValidationError` / `ConflictError`). The signing secret cannot be changed through
the API.

#### Delete a webhook endpoint

```typescript
const { data: deleted } = await checkoutpage.webhooks.delete(webhook.id);
```

Deliveries stop immediately and the endpoint no longer appears in `list()`.

### Customer login on your server

When customers log in on your own site, your server signs a customer token for each one. These
helpers need no API key: the token is signed with your store's signing secret, created under
**Access > Verification methods** in the dashboard. Keep the secret on your server.

```typescript
import {
  signCustomerToken,
  createCustomerSession,
  verifyCustomerSession,
  endCustomerSession,
} from '@checkoutpage/sdk';

// A token for a checkout link (`customer_token`) or for `auth.loginWithToken()` in @checkoutpage/js
const token = await signCustomerToken({
  storeId: process.env.CHECKOUT_PAGE_STORE_ID,
  keyId: process.env.CHECKOUT_PAGE_KEY_ID,
  signingSecret: process.env.CHECKOUT_PAGE_SIGNING_SECRET,
  customer: { id: user.id, email: user.email, name: user.name },
});

// Or swap it for a session on your server, and hand that to init({ store, session }) in the browser
const { session, maxAge } = await createCustomerSession({ store: 'westside-run-club', token });

// Who a session belongs to and what they have access to at your store, or null once it has ended
const access = await verifyCustomerSession({ store: 'westside-run-club', session });
if (access?.checkouts['membership']?.includes('active_subscriber')) {
  // show the members area
}

// When the customer logs out of your site
await endCustomerSession({ session });
```

Each token works once and lasts up to 15 minutes, so sign a new one for each link or page you
render. `createCustomerSession` throws `CustomerTokenRefusedError` when a token is refused; its
`code` says why (`expired`, `replayed`, `bad_signature`, `wrong_seller` and others). The helpers
use Web Crypto and `fetch`, so they also run on edge runtimes.

`store` in `createCustomerSession` and `verifyCustomerSession` takes your store ID or store name.
`verifyCustomerSession` needs it because anyone can create a session for a store of their own:
it returns null for a session from any other store. `signCustomerToken` takes `storeId`, which
must be the ID (the `id` from `GET /v1/account`) because it is signed into the token.

### Test mode

Switch a checkout page, event or form into test mode with `testmode: true`. While it is on, every
purchase on that page is a test purchase: no money is taken, the buyer gets the product for free,
and the records are created with `livemode: false`.

```typescript
await checkoutpage.checkoutPages.update(pageId, { testmode: true });

const { data: pagesInTestMode } = await checkoutpage.checkoutPages.list({ testmode: true });

// Turn it off to take real payments again
await checkoutpage.checkoutPages.update(pageId, { testmode: false });
```

`events` and `forms` take the same field on `create`, `update` and `list`. Page responses carry
`testmode` and `testmodeEnabledAt` (when test mode was switched on, `null` while it is off).

#### Read test records

Pass `livemode: false` to read test records from payments, bookings, subscriptions, subscription
payments, invoices, submissions and tickets:

```typescript
const { data: testPayments } = await checkoutpage.payments.list({ pageId, livemode: false });
const { data: testPayment } = await checkoutpage.payments.get(paymentId, { livemode: false });
const pdf = await checkoutpage.bookings.downloadTicketPdf(bookingId, { livemode: false });
```

Without `livemode`, reads return records in the mode of your API key. A live key (`sk_live_`)
reads live data by default and test data with `livemode: false`. A test key (`sk_test_`) only
reads test data: `livemode: true` with a test key throws an `AuthenticationError` (403).

## Error Handling

The SDK provides typed error classes for different error scenarios:

```typescript
import {
  CheckoutPageError,
  AuthenticationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  ValidationError,
  APIError,
} from '@checkoutpage/sdk';

try {
  const customer = await checkoutpage.customers.get('customer_id');
} catch (error) {
  if (error instanceof AuthenticationError) {
    console.error('Invalid API key');
  } else if (error instanceof NotFoundError) {
    console.error('Customer not found');
  } else if (error instanceof ConflictError) {
    console.error('Resource already exists');
  } else if (error instanceof RateLimitError) {
    console.error('Rate limit exceeded');
  } else if (error instanceof ValidationError) {
    console.error('Validation error');
  } else if (error instanceof APIError) {
    console.error('API error:', error.statusCode, error.message);
  }
}
```

### Error Types

- `CheckoutPageError` - Base error class
- `AuthenticationError` - Invalid API key or authentication failure (401, 403)
- `NotFoundError` - Resource not found (404)
- `ConflictError` - Resource already exists (409)
- `RateLimitError` - Rate limit exceeded (429)
- `ValidationError` - Request validation failed (400, 422)
- `APIError` - Generic API error with status code and response

## TypeScript Support

The SDK is written in TypeScript and provides full type definitions auto-generated from the OpenAPI specification:

```typescript
import type { Customer, Address, Shipping } from '@checkoutpage/sdk';

const customer: Customer = await checkoutpage.customers.get('customer_id');
```

### Advanced Type Usage

Access all generated types for advanced use cases:

```typescript
import type { operations, components, paths } from '@checkoutpage/sdk';

// Get request type for an operation
type CreateCouponRequest =
  operations['coupons/create']['requestBody']['content']['application/json'];

// Get response type
type ListCustomersResponse =
  operations['customers/list']['responses'][200]['content']['application/json'];

// Access schema components
type CustomerId = components['schemas']['CustomerId'];
```

See [TYPE_GENERATION.md](../TYPE_GENERATION.md) for more details on working with generated types.

## Requirements

- Node.js >= 18.0.0
- TypeScript >= 5.0.0 (if using TypeScript)

## Examples

See the [examples](../examples/js) directory for more usage examples.

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for development setup and guidelines.

## License

MIT

## Support

- Documentation: https://docs.checkoutpage.com
- GitHub Issues: https://github.com/checkout-page/checkoutpage-api-sdk/issues
- Email: support@checkoutpage.com
