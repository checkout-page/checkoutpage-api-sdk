import { createCustomerSession, signCustomerToken, verifyCustomerSession } from '@checkoutpage/sdk';

async function main() {
  const token = await signCustomerToken({
    storeId: process.env.CHECKOUT_PAGE_STORE_ID || 'YOUR_STORE_ID',
    keyId: process.env.CHECKOUT_PAGE_KEY_ID || 'YOUR_KEY_ID',
    signingSecret: process.env.CHECKOUT_PAGE_SIGNING_SECRET || 'YOUR_SIGNING_SECRET',
    customer: { id: 'user_123', email: 'customer@example.com', name: 'Sam Customer' },
  });

  // A checkout link that opens with the customer logged in
  console.log(`https://checkoutpage.com/c/your-store/membership?customer_token=${token}`);

  // A session to hand to the browser SDK, signed with a fresh token since each one works once
  const { session } = await createCustomerSession({
    store: process.env.CHECKOUT_PAGE_STORE_ID || 'YOUR_STORE_ID',
    token: await signCustomerToken({
      storeId: process.env.CHECKOUT_PAGE_STORE_ID || 'YOUR_STORE_ID',
      keyId: process.env.CHECKOUT_PAGE_KEY_ID || 'YOUR_KEY_ID',
      signingSecret: process.env.CHECKOUT_PAGE_SIGNING_SECRET || 'YOUR_SIGNING_SECRET',
      customer: { id: 'user_123', email: 'customer@example.com' },
    }),
  });

  const access = await verifyCustomerSession({
    store: process.env.CHECKOUT_PAGE_STORE_ID || 'YOUR_STORE_ID',
    session,
  });
  console.log(access ? `Logged in as ${access.email}` : 'Session ended');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
