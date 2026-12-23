import { createCheckoutPageClient } from '@checkoutpage/sdk';

// The key of a data table you created in the dashboard, with a `title` text field.
const TABLE_KEY = process.env.TABLE_KEY || 'posts';

async function main() {
  const checkoutpage = createCheckoutPageClient({
    apiKey: process.env.CHECKOUTPAGE_API_KEY || 'YOUR_API_KEY',
  });

  try {
    const { data: tables } = await checkoutpage.dataTables.list();
    console.log(tables.map((table) => `${table.key}: ${table.recordCount} records`));

    const { data: records } = await checkoutpage.dataTables.records.list(TABLE_KEY, { limit: 10 });
    console.log('Latest records:', records);

    const { data: record } = await checkoutpage.dataTables.records.create(TABLE_KEY, {
      data: { title: 'Added through the API' },
    });

    await checkoutpage.dataTables.records.update(TABLE_KEY, record.id, {
      data: { title: 'Changed through the API' },
    });

    await checkoutpage.dataTables.records.delete(TABLE_KEY, record.id);
  } catch (error) {
    console.error('Error working with data tables:', error);
  }
}

main();
