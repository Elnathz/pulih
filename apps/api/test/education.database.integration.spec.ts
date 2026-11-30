import { ConflictException, ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../src/modules/database/prisma.service.js';
import { EducationService } from '../src/modules/education/education.service.js';
import { EditorialService } from '../src/modules/education/editorial.service.js';

const directUrl = process.env.WBS21_TEST_DIRECT_URL;
const runtimeUrl = process.env.WBS21_TEST_RUNTIME_URL;

function isolatedUrl(value: string | undefined, user: string): URL {
  const url = new URL(value ?? '');
  if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || !url.port
    || url.pathname !== '/pulih_wbs21_test' || url.username !== user || url.search || url.hash) {
    throw new Error('WBS 2.1 integration tests require a disposable local PostgreSQL database.');
  }
  return url;
}

const actor = () => ({ id: randomUUID(), requestId: randomUUID() });
const approval = (revision: number) => ({ revision, confirmNoClinicalGuidance: true as const });
const author = actor();
const editor = actor();
const reviewer = actor();
const secondReviewer = actor();
const draft = () => ({
  kind: 'EXTERNAL' as const, category: 'pemulihan', slug: 'artikel-' + randomUUID(),
  title: 'Mengenali pemicu', summary: 'Ringkasan orisinal', body: 'Teks edukasi untuk pembaca.',
  sources: [{ title: 'Panduan', publisher: 'Penerbit', url: 'https://example.test/references' }],
  requiresClinicalReview: false,
});

// Seed and mutations are kept in the disposable test container, never in Supabase.
describe.skipIf(!directUrl && !runtimeUrl)('education with the PostgreSQL runtime role', () => {
  let direct: Client;
  const database = new PrismaService();
  const editorial = new EditorialService(database);
  const education = new EducationService(database);

  beforeAll(async () => {
    const directConnection = isolatedUrl(directUrl, 'postgres');
    const runtimeConnection = isolatedUrl(runtimeUrl, 'pulih_runtime');
    if (directConnection.host !== runtimeConnection.host) throw new Error('Test URLs must address the same container.');
    direct = new Client({ connectionString: directConnection.href });
    await direct.connect();
    vi.stubEnv('DATABASE_URL', runtimeConnection.href);
    for (const person of [author, editor, reviewer, secondReviewer]) {
      const authUserId = randomUUID();
      await direct.query('INSERT INTO auth.users (id) VALUES ($1)', [authUserId]);
      await direct.query(
        `INSERT INTO pulih_private.profiles
           (id, auth_user_id, username, timezone, status, locale, updated_at)
         VALUES ($1, $2, $3, 'Asia/Jakarta', 'ACTIVE', 'id', now())`,
        [person.id, authUserId, 'ed_' + person.id.slice(0, 8)],
      );
    }
  });

  afterAll(async () => {
    await database.onModuleDestroy();
    await direct?.end();
    vi.unstubAllEnvs();
  });

  it('seeds categories and limits direct grants to the runtime role', async () => {
    const categories = await education.categories();
    expect(categories.data.map((item) => item.slug)).toContain('pemulihan');
    const grants = await direct.query(`
      SELECT has_table_privilege('anon', 'pulih_private.articles', 'SELECT') AS anonymous_read,
             has_table_privilege('authenticated', 'pulih_private.articles', 'SELECT') AS authenticated_read,
             has_table_privilege('pulih_runtime', 'pulih_private.articles', 'DELETE') AS runtime_delete
    `);
    expect(grants.rows).toEqual([{ anonymous_read: false, authenticated_read: false, runtime_delete: false }]);
  });

  it('audits one concurrent decision, blocks the author and editors, and hides archived articles', async () => {
    const input = draft();
    const original = (await editorial.create(input, author)).data;
    await expect(editorial.create(input, author)).rejects.toBeInstanceOf(ConflictException);
    await expect(education.detail(original.slug)).rejects.toBeInstanceOf(NotFoundException);
    const edited = (await editorial.update(original.id, { revision: original.revision, body: 'Teks baru.' }, editor)).data;
    const queued = (await editorial.submit(edited.id, edited.revision, author)).data;
    await expect(editorial.publish(queued.id, approval(queued.revision), author)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(editorial.publish(queued.id, approval(queued.revision), editor)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(editorial.update(queued.id, { revision: queued.revision, title: 'Judul baru' }, author))
      .rejects.toBeInstanceOf(ConflictException);
    const returned = (await editorial.review(queued.id, {
      revision: queued.revision, decision: 'REVISION_REQUIRED', reason: 'Tambahkan sumber primer.',
    }, reviewer)).data;
    expect(returned.reviewReason).toBe('Tambahkan sumber primer.');
    await expect(education.detail(original.slug)).rejects.toBeInstanceOf(NotFoundException);

    const submitted = (await editorial.submit(returned.id, returned.revision, author)).data;
    expect((await editorial.detail(submitted.id)).data).toMatchObject({
      decisionReasons: [{ revision: queued.revision, reason: 'Tambahkan sumber primer.' }],
    });
    const outcomes = await Promise.allSettled([
      editorial.publish(submitted.id, approval(submitted.revision), reviewer),
      editorial.publish(submitted.id, approval(submitted.revision), secondReviewer),
    ]);
    const [published] = outcomes.filter((result) => result.status === 'fulfilled');
    const [conflict] = outcomes.filter((result) => result.status === 'rejected');
    expect(outcomes.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(conflict?.reason).toBeInstanceOf(ConflictException);
    const row = published!.value.data;
    const audit = await database.getClient().auditLog.findMany({
      where: { entityId: row.id, metadata: { path: ['toStatus'], equals: 'PUBLISHED' } },
    });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.metadata).toMatchObject({ fromStatus: 'PENDING_REVIEW', toStatus: 'PUBLISHED', reviewedRevision: submitted.revision });
    const detail = await education.detail(row.slug);
    expect(detail.data).toMatchObject({ slug: row.slug, sources: input.sources, body: 'Teks baru.' });
    expect(detail.data).not.toHaveProperty('authorId');
    expect(detail.data).not.toHaveProperty('reviewReason');
    await expect(editorial.update(row.id, { revision: row.revision, body: 'Edit terbit.' }, author))
      .rejects.toBeInstanceOf(ConflictException);
    await editorial.archive(row.id, row.revision, 'Perbarui referensi.', reviewer);
    await expect(education.detail(row.slug)).rejects.toBeInstanceOf(NotFoundException);
    expect((await education.list({ limit: 20 })).data.some((item) => item.slug === row.slug)).toBe(false);
  });

  it('blocks publication without sources or operational clinical sign-off', async () => {
    const noSource = (await editorial.create({ ...draft(), sources: [] }, author)).data;
    await expect(editorial.submit(noSource.id, noSource.revision, author)).rejects.toBeInstanceOf(UnprocessableEntityException);
    const clinical = (await editorial.create({ ...draft(), requiresClinicalReview: true }, author)).data;
    const submitted = (await editorial.submit(clinical.id, clinical.revision, author)).data;
    await expect(editorial.publish(submitted.id, approval(submitted.revision), reviewer)).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(education.detail(clinical.slug)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('pages by publication time and ID when two published articles have the same timestamp', async () => {
    const search = 'Halaman-' + randomUUID();
    const ids: { id: string; slug: string }[] = [];
    for (const suffix of ['satu', 'dua']) {
      const created = (await editorial.create({ ...draft(), title: search + ' ' + suffix }, author)).data;
      const queued = (await editorial.submit(created.id, created.revision, author)).data;
      const row = (await editorial.publish(queued.id, approval(queued.revision), reviewer)).data;
      ids.push({ id: row.id, slug: row.slug });
    }
    await direct.query(
      'UPDATE pulih_private.articles SET published_at = $1 WHERE id = ANY ($2::uuid[])',
      [new Date('2026-11-30T00:00:00Z'), ids.map((row) => row.id)],
    );
    const expected = ids.sort((left, right) => right.id.localeCompare(left.id)).map((row) => row.slug);
    const first = await education.list({ search, limit: 1 });
    expect(first.data.map((row) => row.slug)).toEqual(expected.slice(0, 1));
    expect(first.meta.nextCursor).toBeDefined();
    const second = await education.list({ search, limit: 1, cursor: first.meta.nextCursor });
    expect(second.data.map((row) => row.slug)).toEqual(expected.slice(1));
    expect(second.meta.nextCursor).toBeUndefined();
  });
});
