import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CheckoutPageClient, ValidationError, createCheckoutPageClient } from '../../index';
import { loadIntegrationConfig } from '../../test-helpers/integration-config';
import { uniqueSuffix } from '../../test-helpers/test-lib';

type Layouts = {
  embedLayoutType?: 'center' | 'double' | null;
  popupLayoutType?: 'center' | 'double' | null;
};

describe('embed and pop-up layout integration tests', () => {
  let client: CheckoutPageClient;

  beforeAll(() => {
    const config = loadIntegrationConfig();
    client = createCheckoutPageClient({ apiKey: config.apiKey, baseUrl: config.baseUrl });
  });

  const pageTypes = {
    'checkout page': {
      resource: () => client.checkoutPages,
      create: (layouts: Layouts) => {
        const name = `SDK layouts ${uniqueSuffix()}`;
        return client.checkoutPages.create({
          name,
          productData: { title: name, price: { amount: 4900, currency: 'usd' } },
          ...layouts,
        });
      },
    },
    event: {
      resource: () => client.events,
      create: (layouts: Layouts) => {
        const name = `SDK layouts ${uniqueSuffix()}`;
        return client.events.create({
          name,
          title: name,
          eventDetails: {
            type: 'in_person',
            currency: 'usd',
            startDate: '2030-09-01T09:00:00Z',
            endDate: '2030-09-01T17:00:00Z',
            timezone: 'UTC',
            location: 'SDK Event Venue',
          },
          ...layouts,
        });
      },
    },
    form: {
      resource: () => client.forms,
      create: (layouts: Layouts) => {
        const name = `SDK layouts ${uniqueSuffix()}`;
        return client.forms.create({ name, title: name, ...layouts });
      },
    },
  };

  describe.each(Object.entries(pageTypes))('%s', (_, { resource, create }) => {
    let createdIds: string[] = [];

    const createPage = async (layouts: Layouts = {}) => {
      const { data } = await create(layouts);
      createdIds.push(data.id);
      return data;
    };

    afterEach(async () => {
      for (const id of createdIds.splice(0)) {
        await resource()
          .delete(id)
          .catch(() => undefined);
      }
    });

    it('defaults both layouts to center', async () => {
      expect(await createPage()).toMatchObject({
        embedLayoutType: 'center',
        popupLayoutType: 'center',
      });
    });

    it('creates with a layout and reads it back', async () => {
      const layouts = { embedLayoutType: 'double', popupLayoutType: 'center' } as const;

      const page = await createPage(layouts);

      expect(page).toMatchObject(layouts);
      expect((await resource().get(page.id)).data).toMatchObject(layouts);
    });

    it('updates one layout and keeps the other', async () => {
      const page = await createPage({ embedLayoutType: 'double' });

      const { data } = await resource().update(page.id, { popupLayoutType: 'double' });

      expect(data).toMatchObject({ embedLayoutType: 'double', popupLayoutType: 'double' });
    });

    it('resets a layout to center with null', async () => {
      const page = await createPage({ embedLayoutType: 'double' });

      const { data } = await resource().update(page.id, { embedLayoutType: null });

      expect(data.embedLayoutType).toBe('center');
    });

    it('rejects an unknown layout', async () => {
      const page = await createPage();

      await expect(
        // @ts-expect-error not a layout the API knows
        resource().update(page.id, { embedLayoutType: 'split' })
      ).rejects.toThrow(ValidationError);
    });
  });
});
