import { ConflictException, ForbiddenException, UnprocessableEntityException } from '@nestjs/common';
import { vi } from 'vitest';
import { InterventionService } from './intervention.service.js';

const userId = '11111111-1111-4111-8111-111111111111';
const authUserId = '22222222-2222-4222-8222-222222222222';
const templateId = '6b0f1b60-2c4d-4d8e-9f11-000000000001';
const consentId = '33333333-3333-4333-8333-333333333333';
const sessionId = '44444444-4444-4444-8444-444444444444';
const key = '55555555-5555-4555-8555-555555555555';
const requestId = '66666666-6666-4666-8666-666666666666';

const approvedTemplate = {
  id: templateId,
  triggerCode: 'MONEY_STRESS' as const,
  version: 1,
  title: 'Jeda saat tekanan uang atau utang',
  stepsJson: [
    {
      stepId: 'money-pause',
      title: 'Tunda keputusan keuangan 10 menit',
      description: 'Letakkan ponsel sejenak.',
      optional: true,
    },
  ],
  supportOptionsJson: [
    {
      code: 'OFFICIAL_HELP',
      label: 'Lihat daftar kanal bantuan resmi',
      route: '/bantuan',
    },
  ],
  highDistressThreshold: 8,
  clinicalReviewed: false,
  reviewedAt: null,
  sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/gambling',
  status: 'APPROVED' as const,
};

function setup(overrides?: {
  hasInterventionConsent?: boolean;
  template?: typeof approvedTemplate | null;
  priorKey?: { requestHash: string; resourceId: string } | null;
  priorSession?: Record<string, unknown> | null;
}) {
  const auditCreate = vi.fn().mockResolvedValue(undefined);
  const sessionCreate = vi.fn().mockResolvedValue({
    id: sessionId,
    templateId,
    triggerCode: 'MONEY_STRESS',
    beforeLevel: 6,
    afterLevel: 3,
    chosenActions: ['money-pause'],
    skippedSteps: false,
    readyForKarya: true,
    completedAt: new Date('2026-12-01T00:00:00.000Z'),
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
  });
  const idempotencyCreate = vi.fn().mockResolvedValue(undefined);
  const tx = {
    $queryRaw: vi
      .fn()
      .mockResolvedValueOnce([{ id: userId }])
      .mockResolvedValueOnce([
        {
          permitted: true,
          intervention_consent_id:
            overrides?.hasInterventionConsent === false ? null : consentId,
        },
      ]),
    idempotencyKey: {
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockResolvedValue(overrides?.priorKey ?? null),
      create: idempotencyCreate,
    },
    interventionTemplate: {
      findFirst: vi
        .fn()
        .mockResolvedValue(
          overrides?.template === undefined ? approvedTemplate : overrides.template,
        ),
    },
    interventionSession: {
      create: sessionCreate,
      findFirst: vi.fn().mockResolvedValue(overrides?.priorSession ?? null),
    },
    auditLog: { create: auditCreate },
  };
  const client = {
    interventionTemplate: {
      findMany: vi.fn().mockResolvedValue([approvedTemplate]),
    },
    interventionSession: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    $transaction: vi.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  return {
    service: new InterventionService({ getClient: () => client } as never),
    client,
    tx,
    auditCreate,
    sessionCreate,
  };
}

describe('InterventionService', () => {
  it('returns only approved templates with non-clinical metadata and crisis referral', async () => {
    const { service, client } = setup();
    const list = await service.listTemplates({ trigger: 'MONEY_STRESS', urgeLevel: 9 });
    expect(client.interventionTemplate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'APPROVED', triggerCode: 'MONEY_STRESS' },
      }),
    );
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      triggerCode: 'MONEY_STRESS',
      highDistress: true,
      showKaryaOption: false,
      guidanceScope: 'NON_CLINICAL_SELF_HELP',
      clinicalReviewed: false,
      crisisReferral: { emphasized: true, helpRoute: '/bantuan' },
    });
  });

  it('rejects saving a session when the user has no active intervention consent', async () => {
    const { service, sessionCreate } = setup({ hasInterventionConsent: false });
    await expect(
      service.createSession(
        {
          templateId,
          triggerCode: 'MONEY_STRESS',
          beforeLevel: 6,
          afterLevel: 3,
          chosenActions: ['money-pause'],
          completed: true,
        },
        { profileId: userId, authUserId, requestId },
        key,
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it('rejects non-approved templates, mismatched triggers, or unknown step IDs', async () => {
    const missing = setup({ template: null });
    await expect(
      missing.service.createSession(
        { templateId, triggerCode: 'MONEY_STRESS', chosenActions: [] },
        { profileId: userId, authUserId, requestId },
        key,
      ),
    ).rejects.toThrow(UnprocessableEntityException);

    const mismatched = setup();
    await expect(
      mismatched.service.createSession(
        { templateId, triggerCode: 'BOREDOM', chosenActions: [] },
        { profileId: userId, authUserId, requestId },
        key,
      ),
    ).rejects.toThrow(UnprocessableEntityException);

    const badStep = setup();
    await expect(
      badStep.service.createSession(
        {
          templateId,
          triggerCode: 'MONEY_STRESS',
          chosenActions: ['nonexistent-step'],
        },
        { profileId: userId, authUserId, requestId },
        key,
      ),
    ).rejects.toThrow(UnprocessableEntityException);
  });

  it('stores session with verified consentId, denies Karya during high distress, and keeps audit metadata minimal', async () => {
    const { service, sessionCreate, auditCreate } = setup();
    sessionCreate.mockResolvedValueOnce({
      id: sessionId,
      templateId,
      triggerCode: 'MONEY_STRESS',
      beforeLevel: 9,
      afterLevel: 9,
      chosenActions: ['money-pause'],
      skippedSteps: false,
      readyForKarya: false,
      completedAt: new Date('2026-12-01T00:00:00.000Z'),
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
    });

    const saved = await service.createSession(
      {
        templateId,
        triggerCode: 'MONEY_STRESS',
        beforeLevel: 9,
        afterLevel: 9,
        chosenActions: ['money-pause'],
        readyForKarya: true,
        completed: true,
      },
      { profileId: userId, authUserId, requestId },
      key,
    );

    expect(sessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId,
          consentId,
          readyForKarya: false,
        }),
      }),
    );
    expect(saved.highDistress).toBe(true);
    expect(saved.showKaryaOption).toBe(false);
    expect(auditCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'intervention.session.created',
          metadata: { templateId },
        }),
      }),
    );
  });

  it('rejects idempotency key reuse with a conflicting payload', async () => {
    const { service } = setup({
      priorKey: { requestHash: 'different-hash', resourceId: sessionId },
    });
    await expect(
      service.createSession(
        { templateId, triggerCode: 'MONEY_STRESS', chosenActions: [] },
        { profileId: userId, authUserId, requestId },
        key,
      ),
    ).rejects.toThrow(ConflictException);
  });
});
