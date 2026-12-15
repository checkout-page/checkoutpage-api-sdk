import { createCheckoutPageClient } from '@checkoutpage/sdk';

async function main() {
  const checkoutpage = createCheckoutPageClient({
    apiKey: process.env.CHECKOUTPAGE_API_KEY || 'YOUR_API_KEY',
  });

  const pageId = process.env.CHECKOUTPAGE_PAGE_ID || 'YOUR_CHECKOUT_PAGE_ID';

  try {
    // See what pausing two payments would do. This changes nothing.
    const { data: preview } = await checkoutpage.subscriptionPauses.preview({
      pageId,
      payments: 2,
    });
    console.log('Preview:', preview);

    await checkoutpage.subscriptionPauses.create({
      pageId,
      payments: 2,
      sendCustomerEmail: true,
    });

    // The pause runs in the background. Check its progress.
    const { data: latest } = await checkoutpage.subscriptionPauses.latest({ pageId });
    console.log('Latest pause:', latest);
  } catch (error) {
    console.error('Error pausing subscriptions:', error);
  }
}

main();
