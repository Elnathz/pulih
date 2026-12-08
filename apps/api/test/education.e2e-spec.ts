import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const id = '11111111-1111-4111-8111-111111111111';
const publishedAt = new Date('2026-11-30T00:00:00Z');
const article = {
  id,
  slug: 'kenali-pemicu',
  title: 'Kenali pemicu',
  summary: 'Catatan edukasi',
  body: 'Isi artikel.',
  sources: [{ title: 'Sumber', publisher: 'Penerbit', url: 'https://example.test/reference' }],
  category: { slug: 'pemulihan', name: 'Pemulihan' },
  kind: 'INTERNAL',
  reviewedAt: publishedAt,
  publishedAt,
  authorId: id,
  reviewReason: 'Catatan privat',
};
const findMany = vi.fn().mockResolvedValue([article]);
const findFirst = vi.fn().mockImplementation(({ where }: { where: { slug: string } }) =>
  Promise.resolve(where.slug === article.slug ? article : null));

describe('education HTTP boundaries', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService).useValue({ getClient: () => ({ article: { findMany, findFirst } }) })
      .overrideProvider(AuthService).useValue({
        authenticate: vi.fn((token: string) => Promise.resolve({
          authUserId: id,
          profile: { id, status: 'ACTIVE', adultConfirmed: true, roles: [token === 'editor' ? 'ADMIN' : 'USER'] },
        })),
        assertEmailVerified: vi.fn(),
        assertRequiredConsents: vi.fn(),
      }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });
  afterAll(async () => { await app.close(); });

  it('lists published summaries for guests with a bounded query and no editorial fields', async () => {
    const result = await request(app.getHttpServer())
      .get('/api/v1/education/articles?category=pemulihan&search=pemicu&limit=1').expect(200);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ status: 'PUBLISHED', category: { slug: 'pemulihan' } }),
      take: 2,
    }));
    expect(result.body.data[0]).toMatchObject({ slug: article.slug, title: article.title, category: article.category });
    expect(result.body.data[0]).not.toHaveProperty('authorId');
    expect(result.body.data[0]).not.toHaveProperty('reviewReason');
    expect(result.body.data[0]).not.toHaveProperty('body');
  });

  it('returns published details and hides nonpublic slugs', async () => {
    const result = await request(app.getHttpServer()).get('/api/v1/education/articles/kenali-pemicu').expect(200);
    expect(result.body.data).toMatchObject({ slug: article.slug, body: article.body, sources: article.sources });
    expect(result.body.data).not.toHaveProperty('authorId');
    expect(result.body.data).not.toHaveProperty('reviewReason');
    await request(app.getHttpServer()).get('/api/v1/education/articles/draft-only').expect(404);
    expect(findFirst).toHaveBeenLastCalledWith(expect.objectContaining({
      where: { slug: 'draft-only', status: 'PUBLISHED' },
    }));
  });

  it('rejects invalid paging and prevents guests or ordinary users from entering the editor', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/v1/education/articles?limit=51').expect(400);
    await request(server).get('/api/v1/admin/articles').expect(401);
    await request(server).get('/api/v1/admin/articles').set('Authorization', 'Bearer member').expect(403);
    await request(server).post('/api/v1/admin/articles').set('Authorization', 'Bearer editor')
      .send({ title: 'Incomplete article', authorId: id }).expect(400);
    await request(server).post('/api/v1/admin/articles/' + id + '/publish')
      .set('Authorization', 'Bearer editor').send({ revision: 1 }).expect(400);
  });
});
