import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { Roles } from '../src/modules/auth/auth.decorators.js';

@Controller('protected-test')
class ProtectedTestController {
  @Get()
  @Roles('USER')
  read() {
    return { data: 'protected' };
  }
}

describe('authentication boundary (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ProtectedTestController],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => { await app.close(); });

  it('keeps health public while denying a private route without a token', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    const result = await request(app.getHttpServer()).get('/api/v1/protected-test').expect(401);
    expect(result.body.error).toMatchObject({ code: 'UNAUTHORIZED' });
    expect(result.body.error.requestId).toEqual(expect.any(String));
    expect(result.headers['cache-control']).toContain('no-store');
  });
});
