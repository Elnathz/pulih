import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { RequestHandler } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { MAX_KARYA_IMAGE_BYTES } from '../src/modules/karya/karya-image.js';
import { KaryaService } from '../src/modules/karya/karya.service.js';
import { PartnerController } from '../src/modules/karya/partner.controller.js';

describe('POST /partner/images', () => {
  let app: INestApplication;
  const uploadKaryaImage = vi.fn(async () => ({ objectKey: 'private/example.png' }));

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [PartnerController],
      providers: [{ provide: KaryaService, useValue: { uploadKaryaImage } }],
    }).compile();
    app = module.createNestApplication({ logger: false });
    const fixtureIdentity: RequestHandler = (req, _res, next) => {
      Object.assign(req, {
        requestId: 'image-fixture',
        identity: { profile: { id: '00000000-0000-4000-8000-000000000001', roles: ['USER'] } },
      });
      next();
    };
    app.use(fixtureIdentity);
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('passes one uploaded file and its purpose to the service', async () => {
    const response = await request(app.getHttpServer())
      .post('/partner/images')
      .field('kind', 'PARTNER_LOGO')
      .attach('file', Buffer.from('fixture'), { filename: 'logo.png', contentType: 'image/png' });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ data: { objectKey: 'private/example.png' } });
    expect(uploadKaryaImage).toHaveBeenCalledWith(
      { kind: 'PARTNER_LOGO' },
      expect.objectContaining({ mimetype: 'image/png', size: 7 }),
      expect.objectContaining({ roles: ['USER'] }),
    );
  });

  it('allows a file of exactly 2 MiB to reach image validation', async () => {
    const response = await request(app.getHttpServer())
      .post('/partner/images')
      .field('kind', 'JOB_COVER')
      .attach('file', Buffer.alloc(MAX_KARYA_IMAGE_BYTES), { filename: 'max.png', contentType: 'image/png' });
    expect(response.status).toBe(201);
  });

  it('rejects requests over the upload limit before they reach the service', async () => {
    uploadKaryaImage.mockClear();
    const response = await request(app.getHttpServer())
      .post('/partner/images')
      .field('kind', 'JOB_COVER')
      .attach('file', Buffer.alloc(MAX_KARYA_IMAGE_BYTES + 1), { filename: 'large.png', contentType: 'image/png' });
    expect(response.status).toBe(413);
    expect(uploadKaryaImage).not.toHaveBeenCalled();
  });
});
