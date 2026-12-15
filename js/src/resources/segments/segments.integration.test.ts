import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { CheckoutPageClient, createCheckoutPageClient, NotFoundError } from '../../index';
import type { SegmentRule } from '../../index';
import { loadIntegrationConfig } from '../../test-helpers/integration-config';
import { fakeObjectId, uniqueSuffix } from '../../test-helpers/test-lib';

describe('Segments and tags integration tests', () => {
  let client: CheckoutPageClient;
  const segmentIds: string[] = [];
  const tagIds: string[] = [];

  beforeAll(() => {
    const config = loadIntegrationConfig();
    client = createCheckoutPageClient({ apiKey: config.apiKey, baseUrl: config.baseUrl });
  });

  afterEach(async () => {
    for (const id of segmentIds.splice(0)) {
      await client.segments.delete(id).catch(() => undefined);
    }
    for (const id of tagIds.splice(0)) {
      await client.tags.delete(id).catch(() => undefined);
    }
  });

  it('creates, reads, updates and deletes a tag', async () => {
    const name = `SDK tag ${uniqueSuffix()}`;
    const { data: tag } = await client.tags.create({ name, note: 'Created by the SDK tests' });
    tagIds.push(tag.id);

    expect(tag.name).toBe(name);

    const { data: fetched } = await client.tags.get(tag.id);
    expect(fetched.id).toBe(tag.id);

    const { data: updated } = await client.tags.update(tag.id, { note: 'Updated' });
    expect(updated.note).toBe('Updated');

    const { data: list } = await client.tags.list({ limit: 100 });
    expect(list.map((t) => t.id)).toContain(tag.id);

    await client.tags.delete(tag.id);
    await expect(client.tags.get(tag.id)).rejects.toThrow(NotFoundError);
  });

  it('previews, creates, archives and deletes a segment', async () => {
    const { data: tag } = await client.tags.create({ name: `SDK tag ${uniqueSuffix()}` });
    tagIds.push(tag.id);

    const rule: SegmentRule = {
      match: 'all',
      rules: [{ match: 'any', rules: [{ type: 'tag', tag: tag.id }] }],
    };

    const { data: preview } = await client.segments.preview({ rule });
    expect(preview.customerCount).toBe(0);

    const { data: segment } = await client.segments.create({
      name: `SDK segment ${uniqueSuffix()}`,
      rule,
    });
    segmentIds.push(segment.id);

    const { data: renamed } = await client.segments.update(segment.id, { note: 'Updated' });
    expect(renamed.note).toBe('Updated');

    const { data: archived } = await client.segments.archive(segment.id);
    expect(archived.archivedAt).not.toBeNull();

    const { data: archivedList } = await client.segments.list({ archived: true, limit: 100 });
    expect(archivedList.map((s) => s.id)).toContain(segment.id);

    const { data: unarchived } = await client.segments.unarchive(segment.id);
    expect(unarchived.archivedAt).toBeNull();

    const members = await client.customers.list({ segmentId: segment.id });
    expect(members.data).toEqual([]);
  });

  it('throws NotFoundError for an unknown segment', async () => {
    await expect(client.segments.get(fakeObjectId('segment'))).rejects.toThrow(NotFoundError);
  });
});
