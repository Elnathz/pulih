import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import {
  buildCrisisReferral,
  decodeSessionCursor,
  encodeSessionCursor,
  evaluateDistressState,
  evaluateKaryaEligibility,
  interventionDisclaimer,
  interventionRequestHash,
  parseSupportOptions,
  parseTemplateSteps,
  validateChosenActions,
} from './intervention-rules.js';
import type {
  CreateInterventionSessionDto,
  InterventionSessionDto,
  InterventionSessionsListEnvelopeDto,
  InterventionSessionsQueryDto,
  InterventionTemplateDto,
  InterventionTemplatesQueryDto,
  InterventionTrigger,
} from './intervention.dto.js';

const operation = 'intervention.session.create';
const idempotencyLifetime = 86_400_000;
const defaultPageLimit = 20;

export interface InterventionActor {
  profileId: string;
  authUserId: string;
  requestId: string;
}

interface SessionRecordView {
  id: string;
  templateId: string;
  triggerCode: InterventionTrigger;
  beforeLevel: number | null;
  afterLevel: number | null;
  chosenActions: unknown;
  skippedSteps: boolean;
  readyForKarya: boolean;
  completedAt: Date | null;
  createdAt: Date;
}

function toSessionDto(
  row: SessionRecordView,
  threshold = 8,
): InterventionSessionDto {
  const highDistress = evaluateDistressState({
    beforeLevel: row.beforeLevel,
    afterLevel: row.afterLevel,
    threshold,
  });
  const showKaryaOption = evaluateKaryaEligibility({
    readyForKarya: row.readyForKarya,
    highDistress,
  });
  return {
    id: row.id,
    templateId: row.templateId,
    triggerCode: row.triggerCode,
    beforeLevel: row.beforeLevel,
    afterLevel: row.afterLevel,
    chosenActions: Array.isArray(row.chosenActions)
      ? row.chosenActions.filter((item): item is string => typeof item === 'string')
      : [],
    skippedSteps: row.skippedSteps,
    readyForKarya: row.readyForKarya,
    showKaryaOption,
    highDistress,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    crisisReferral: buildCrisisReferral(highDistress),
  };
}

@Injectable()
export class InterventionService {
  constructor(private readonly database: PrismaService) {}

  async listTemplates(
    query: InterventionTemplatesQueryDto,
  ): Promise<InterventionTemplateDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.database
        .getClient()
        .interventionTemplate.findMany({
          where: {
            status: 'APPROVED',
            ...(query.trigger ? { triggerCode: query.trigger } : {}),
          },
          orderBy: [{ triggerCode: 'asc' }, { version: 'desc' }],
          select: {
            id: true,
            triggerCode: true,
            version: true,
            title: true,
            stepsJson: true,
            supportOptionsJson: true,
            highDistressThreshold: true,
            clinicalReviewed: true,
            reviewedAt: true,
            sourceUrl: true,
          },
        });

      return rows.map((row) => {
        const highDistress = evaluateDistressState({
          urgeLevel: query.urgeLevel ?? null,
          threshold: row.highDistressThreshold,
        });
        return {
          id: row.id,
          triggerCode: row.triggerCode,
          version: row.version,
          title: row.title,
          steps: parseTemplateSteps(row.stepsJson),
          supportOptions: parseSupportOptions(row.supportOptionsJson),
          highDistressThreshold: row.highDistressThreshold,
          highDistress,
          showKaryaOption: false,
          guidanceScope: 'NON_CLINICAL_SELF_HELP',
          clinicalReviewed: row.clinicalReviewed,
          reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
          sourceUrl: row.sourceUrl,
          disclaimer: interventionDisclaimer,
          crisisReferral: buildCrisisReferral(highDistress),
        };
      });
    });
  }

  async createSession(
    input: CreateInterventionSessionDto,
    actor: InterventionActor,
    key: string,
  ): Promise<InterventionSessionDto> {
    const userId = actor.profileId;
    const normalizedPayload = {
      templateId: input.templateId,
      triggerCode: input.triggerCode,
      beforeLevel: input.beforeLevel ?? null,
      afterLevel: input.afterLevel ?? null,
      chosenActions: [...new Set(input.chosenActions)],
      skippedSteps: input.skippedSteps ?? false,
      readyForKarya: input.readyForKarya ?? false,
      completed: input.completed ?? false,
    };
    const hash = interventionRequestHash([userId, normalizedPayload]);
    const ledgerWhere = { userId, operation, key };

    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        const [profile] = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM pulih_private.profiles
          WHERE id = ${userId}::uuid AND auth_user_id = ${actor.authUserId}::uuid
            AND status = 'ACTIVE' AND adult_confirmed_at IS NOT NULL FOR UPDATE`;
        if (!profile) throw new ForbiddenException();

        const [access] = await tx.$queryRaw<
          { permitted: boolean; intervention_consent_id: string | null }[]
        >`
          SELECT
            EXISTS (
              SELECT 1 FROM pulih_private.user_roles ur
              JOIN pulih_private.roles r ON r.id = ur.role_id
              WHERE ur.user_id = ${userId}::uuid AND r.code = 'USER'
            )
            AND (
              SELECT count(*) FROM pulih_private.consents
              WHERE user_id = ${userId}::uuid
                AND purpose IN ('terms', 'privacy')
                AND revoked_at IS NULL
            ) = 2 AS permitted,
            (
              SELECT id::text FROM pulih_private.consents
              WHERE user_id = ${userId}::uuid
                AND purpose = 'intervention'
                AND revoked_at IS NULL
              LIMIT 1
            ) AS intervention_consent_id`;

        // PRD FR-11.2 & TDD 3.3: saving an intervention session requires an active opt-in consent.
        if (!access?.permitted || !access.intervention_consent_id) {
          throw new ForbiddenException();
        }

        const now = new Date();
        await tx.idempotencyKey.deleteMany({
          where: { userId, operation, expiresAt: { lte: now } },
        });
        const prior = await tx.idempotencyKey.findUnique({
          where: { userId_operation_key: ledgerWhere },
        });

        if (prior) {
          if (prior.requestHash !== hash) throw new ConflictException();
          const existing = await tx.interventionSession.findFirst({
            where: { id: prior.resourceId, userId },
            select: {
              id: true,
              templateId: true,
              triggerCode: true,
              beforeLevel: true,
              afterLevel: true,
              chosenActions: true,
              skippedSteps: true,
              readyForKarya: true,
              completedAt: true,
              createdAt: true,
              template: { select: { highDistressThreshold: true } },
            },
          });
          if (!existing) throw new ConflictException();
          return toSessionDto(existing, existing.template.highDistressThreshold);
        }

        const template = await tx.interventionTemplate.findFirst({
          where: { id: input.templateId, status: 'APPROVED' },
          select: {
            id: true,
            triggerCode: true,
            stepsJson: true,
            highDistressThreshold: true,
          },
        });
        if (!template || template.triggerCode !== input.triggerCode) {
          throw new UnprocessableEntityException();
        }

        const validSteps = new Set(
          parseTemplateSteps(template.stepsJson).map((step) => step.stepId),
        );
        const chosenActions = validateChosenActions(
          input.chosenActions,
          validSteps,
        );
        const highDistress = evaluateDistressState({
          beforeLevel: normalizedPayload.beforeLevel,
          afterLevel: normalizedPayload.afterLevel,
          threshold: template.highDistressThreshold,
        });
        const readyForKarya = evaluateKaryaEligibility({
          readyForKarya: normalizedPayload.readyForKarya,
          highDistress,
        });

        const saved = await tx.interventionSession.create({
          data: {
            userId,
            templateId: template.id,
            triggerCode: template.triggerCode,
            beforeLevel: normalizedPayload.beforeLevel,
            afterLevel: normalizedPayload.afterLevel,
            chosenActions,
            skippedSteps: normalizedPayload.skippedSteps,
            readyForKarya,
            consentId: access.intervention_consent_id,
            completedAt: normalizedPayload.completed ? now : null,
          },
          select: {
            id: true,
            templateId: true,
            triggerCode: true,
            beforeLevel: true,
            afterLevel: true,
            chosenActions: true,
            skippedSteps: true,
            readyForKarya: true,
            completedAt: true,
            createdAt: true,
          },
        });

        await tx.idempotencyKey.create({
          data: {
            userId,
            operation,
            key,
            requestHash: hash,
            resourceId: saved.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        // Keep audit metadata free of urge levels or sensitive behavioral details (AGENTS 10).
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: 'intervention.session.created',
            entityType: 'intervention_session',
            entityId: saved.id,
            requestId: actor.requestId,
            metadata: { templateId: template.id },
            occurredAt: now,
          },
        });

        return toSessionDto(saved, template.highDistressThreshold);
      }),
    );
  }

  async listSessions(
    userId: string,
    query: InterventionSessionsQueryDto,
  ): Promise<InterventionSessionsListEnvelopeDto> {
    const limit = query.limit ?? defaultPageLimit;
    const cursor = query.cursor ? decodeSessionCursor(query.cursor) : null;

    return this.withDatabase(async () => {
      const rows = await this.database
        .getClient()
        .interventionSession.findMany({
          where: {
            userId,
            ...(cursor
              ? {
                  OR: [
                    { createdAt: { lt: cursor.createdAt } },
                    { createdAt: cursor.createdAt, id: { lt: cursor.id } },
                  ],
                }
              : {}),
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: limit + 1,
          select: {
            id: true,
            templateId: true,
            triggerCode: true,
            beforeLevel: true,
            afterLevel: true,
            chosenActions: true,
            skippedSteps: true,
            readyForKarya: true,
            completedAt: true,
            createdAt: true,
            template: { select: { highDistressThreshold: true } },
          },
        });

      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      const last = page.at(-1);
      return {
        data: page.map((row) =>
          toSessionDto(row, row.template.highDistressThreshold),
        ),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeSessionCursor({
                  createdAt: last.createdAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  private async withDatabase<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }
}
