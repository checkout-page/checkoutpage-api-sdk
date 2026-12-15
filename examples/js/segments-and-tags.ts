import { createCheckoutPageClient } from '@checkoutpage/sdk';

async function main() {
  const checkoutpage = createCheckoutPageClient({
    apiKey: process.env.CHECKOUTPAGE_API_KEY || 'YOUR_API_KEY',
  });

  try {
    const { data: customer } = await checkoutpage.customers.create({
      name: 'Erik Lindqvist',
      email: 'erik@example.com',
      tags: ['Members'],
    });

    const { data: vip } = await checkoutpage.tags.create({ name: 'VIP' });
    await checkoutpage.customers.tags.set(customer.id, { tags: ['Members', 'VIP'] });

    // Active subscribers who are not VIPs
    const rule = {
      match: 'all' as const,
      rules: [
        {
          match: 'any' as const,
          rules: [{ type: 'relationship' as const, relationship: 'active_subscriber' as const }],
        },
        { match: 'none' as const, rules: [{ type: 'tag' as const, tag: vip.id }] },
      ],
    };

    const { data: preview } = await checkoutpage.segments.preview({ rule });
    console.log(`The segment would match ${preview.customerCount} customers`);

    const { data: segment } = await checkoutpage.segments.create({
      name: 'Subscribers, not VIP',
      rule,
    });

    const members = await checkoutpage.customers.list({ segmentId: segment.id, limit: 10 });
    console.log(members.data.map((member) => member.email));

    const { data: audience } = await checkoutpage.customers.audience(customer.id);
    console.log('Audience:', audience);
  } catch (error) {
    console.error('Error working with segments and tags:', error);
  }
}

main();
