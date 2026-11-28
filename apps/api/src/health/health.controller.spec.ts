import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

// Also serves as the WBS 1.5 PoC: HealthService is injected through the
// constructor, so this test fails if decorator metadata is not emitted.
describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [HealthService],
    }).compile();

    controller = moduleRef.get(HealthController);
  });

  it('returns ok wrapped in the data envelope', () => {
    expect(controller.getHealth()).toEqual({ data: { status: 'ok' } });
  });
});
