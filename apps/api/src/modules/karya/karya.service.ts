import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import type {
  JobAssignmentStatus,
  JobDeliverableType,
  JobFundingStatus,
  JobStatus,
  PartnerStatus,
} from '../../generated/prisma/enums.js';
import { SlotUnavailableException } from '../../common/api-exception.filter.js';
import { PrismaService } from '../database/prisma.service.js';
import {
  assertFundingPublishInvariant,
  decodeKaryaCursor,
  encodeKaryaCursor,
  fundingLabelOf,
  KARYA_NON_ESCROW_NOTICE,
  KARYA_SANDBOX_NOTICE,
  karyaRequestHash,
  parseRewardIdr,
  sanitizeKaryaText,
} from './karya-rules.js';
import type {
  AdminJobDecisionDto,
  AdminJobsQueryDto,
  AdminPartnerDecisionDto,
  AdminPartnersQueryDto,
  ApplyPartnerProfileDto,
  ClosePartnerJobDto,
  CreatePartnerJobDto,
  KaryaAssignmentItemDto,
  KaryaAssignmentListEnvelopeDto,
  KaryaAssignmentsQueryDto,
  KaryaJobItemDto,
  KaryaJobListEnvelopeDto,
  KaryaJobsQueryDto,
  KaryaPageQueryDto,
  PartnerListEnvelopeDto,
  PartnerProfileDto,
  SkillItemDto,
  SkillRequirementInputDto,
  UpdatePartnerJobDto,
} from './karya.dto.js';

const idempotencyLifetime = 86_400_000;

export interface KaryaActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

interface PartnerRow {
  id: string;
  ownerId: string;
  displayName: string;
  description: string;
  demoOnly: boolean;
  status: PartnerStatus;
  verifiedBy: string | null;
  verifiedAt: Date | null;
  reviewReasonCode: string | null;
  createdAt: Date;
  updatedAt: Date;
  owner: { username: string };
}

interface JobRow {
  id: string;
  partnerId: string;
  title: string;
  description: string;
  instructions: string;
  deliverableType: JobDeliverableType;
  acceptanceCriteria: string;
  estimatedMinutes: number;
  rewardIdr: bigint;
  quota: number;
  claimedCount: number;
  deadlineAt: Date;
  revisionLimit: number;
  paymentCommitment: string;
  fundingStatus: JobFundingStatus;
  status: JobStatus;
  demoOnly: boolean;
  revision: number;
  reviewReasonCode: string | null;
  reviewNote: string | null;
  createdAt: Date;
  updatedAt: Date;
  partner: {
    id: string;
    displayName: string;
    demoOnly: boolean;
    status: PartnerStatus;
    verifiedAt: Date | null;
  };
  skillRequirements: Array<{
    minLevel: number;
    skill: { id: string; code: string; name: string };
  }>;
}

interface LockedPartnerRow {
  id: string;
  owner_id: string;
  status: PartnerStatus;
  demo_only: boolean;
}

interface LockedJobRow {
  id: string;
  partner_id: string;
  partner_owner_id: string;
  partner_status: PartnerStatus;
  partner_demo_only: boolean;
  status: JobStatus;
  funding_status: JobFundingStatus;
  demo_only: boolean;
  deadline_at: Date;
  revision: number;
}

interface ClaimedJobRow {
  id: string;
  partner_id: string;
  title: string;
  instructions: string;
  deliverable_type: JobDeliverableType;
  acceptance_criteria: string;
  reward_idr: bigint;
  deadline_at: Date;
  revision_limit: number;
  payment_commitment: string;
  demo_only: boolean;
  funding_status: JobFundingStatus;
  quota: number;
  claimed_count: number;
}

interface LockedAssignmentRow {
  id: string;
  job_id: string;
  worker_id: string;
  status: JobAssignmentStatus;
  deadline_snapshot: Date;
}

interface AssignmentRow {
  id: string;
  jobId: string;
  workerId: string;
  status: JobAssignmentStatus;
  titleSnapshot: string;
  instructionsSnapshot: string;
  deliverableTypeSnapshot: JobDeliverableType;
  criteriaSnapshot: string;
  rewardSnapshot: bigint;
  deadlineSnapshot: Date;
  revisionLimitSnapshot: number;
  paymentCommitmentSnapshot: string;
  demoOnlySnapshot: boolean;
  fundingStatusSnapshot: JobFundingStatus;
  revisionsUsed: number;
  assignedAt: Date;
  startedAt: Date | null;
  expiresAt: Date | null;
  updatedAt: Date;
  worker: { username: string };
  job: {
    id: string;
    partnerId: string;
    partner: {
      id: string;
      ownerId: string;
      displayName: string;
      demoOnly: boolean;
      status: PartnerStatus;
      verifiedAt: Date | null;
    };
  };
  statusEvents?: Array<{
    id: string;
    actorId: string | null;
    fromStatus: JobAssignmentStatus | null;
    toStatus: JobAssignmentStatus;
    reasonCode: string;
    createdAt: Date;
  }>;
}

const assignmentInclude = {
  worker: { select: { username: true } },
  job: {
    select: {
      id: true,
      partnerId: true,
      partner: {
        select: {
          id: true,
          ownerId: true,
          displayName: true,
          demoOnly: true,
          status: true,
          verifiedAt: true,
        },
      },
    },
  },
} as const;

const assignmentDetailInclude = {
  ...assignmentInclude,
  statusEvents: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.JobAssignmentInclude;

function toAssignmentDto(
  row: AssignmentRow,
  includeEvents: boolean,
): KaryaAssignmentItemDto {
  return {
    id: row.id,
    jobId: row.jobId,
    partnerId: row.job.partnerId,
    partner: {
      id: row.job.partner.id,
      displayName: row.job.partner.displayName,
      demoOnly: row.job.partner.demoOnly,
      status: row.job.partner.status,
      verifiedAt: row.job.partner.verifiedAt
        ? row.job.partner.verifiedAt.toISOString()
        : null,
    },
    workerId: row.workerId,
    workerUsername: row.worker.username,
    status: row.status,
    titleSnapshot: row.titleSnapshot,
    instructionsSnapshot: row.instructionsSnapshot,
    deliverableTypeSnapshot: row.deliverableTypeSnapshot,
    criteriaSnapshot: row.criteriaSnapshot,
    rewardSnapshot: row.rewardSnapshot.toString(),
    deadlineSnapshot: row.deadlineSnapshot.toISOString(),
    revisionLimitSnapshot: row.revisionLimitSnapshot,
    paymentCommitmentSnapshot: row.paymentCommitmentSnapshot,
    demoOnlySnapshot: row.demoOnlySnapshot,
    fundingStatusSnapshot: row.fundingStatusSnapshot,
    fundingLabel: fundingLabelOf(
      row.demoOnlySnapshot,
      row.fundingStatusSnapshot,
    ),
    nonEscrowNotice: row.demoOnlySnapshot
      ? `${KARYA_SANDBOX_NOTICE} ${KARYA_NON_ESCROW_NOTICE}`
      : KARYA_NON_ESCROW_NOTICE,
    revisionsUsed: row.revisionsUsed,
    assignedAt: row.assignedAt.toISOString(),
    startedAt: row.startedAt ? row.startedAt.toISOString() : null,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
    ...(includeEvents && row.statusEvents
      ? {
          events: row.statusEvents.map((ev) => ({
            id: ev.id,
            actorId: ev.actorId,
            fromStatus: ev.fromStatus,
            toStatus: ev.toStatus,
            reasonCode: ev.reasonCode,
            createdAt: ev.createdAt.toISOString(),
          })),
        }
      : {}),
  };
}

const jobInclude = {
  partner: {
    select: {
      id: true,
      displayName: true,
      demoOnly: true,
      status: true,
      verifiedAt: true,
    },
  },
  skillRequirements: {
    include: {
      skill: { select: { id: true, code: true, name: true } },
    },
  },
} as const;

function toPartnerDto(row: PartnerRow): PartnerProfileDto {
  return {
    id: row.id,
    ownerId: row.ownerId,
    ownerUsername: row.owner.username,
    displayName: row.displayName,
    description: row.description,
    demoOnly: row.demoOnly,
    status: row.status,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    reviewReasonCode: row.reviewReasonCode,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toJobDto(row: JobRow, now: Date, includeReviewFeedback: boolean): KaryaJobItemDto {
  const remainingSlots = Math.max(0, row.quota - row.claimedCount);
  const isClaimable =
    row.status === 'OPEN' &&
    row.partner.status === 'VERIFIED' &&
    (row.fundingStatus === 'CONFIRMED' ||
      row.fundingStatus === 'SANDBOX_FUNDED') &&
    row.deadlineAt.getTime() > now.getTime() &&
    remainingSlots > 0;

  return {
    id: row.id,
    partnerId: row.partnerId,
    partner: {
      id: row.partner.id,
      displayName: row.partner.displayName,
      demoOnly: row.partner.demoOnly,
      status: row.partner.status,
      verifiedAt: row.partner.verifiedAt
        ? row.partner.verifiedAt.toISOString()
        : null,
    },
    title: row.title,
    description: row.description,
    instructions: row.instructions,
    deliverableType: row.deliverableType,
    acceptanceCriteria: row.acceptanceCriteria,
    estimatedMinutes: row.estimatedMinutes,
    rewardIdr: row.rewardIdr.toString(),
    quota: row.quota,
    claimedCount: row.claimedCount,
    remainingSlots,
    deadlineAt: row.deadlineAt.toISOString(),
    revisionLimit: row.revisionLimit,
    paymentCommitment: row.paymentCommitment,
    fundingStatus: row.fundingStatus,
    fundingLabel: fundingLabelOf(row.demoOnly, row.fundingStatus),
    status: row.status,
    demoOnly: row.demoOnly,
    isClaimable,
    nonEscrowNotice: row.demoOnly
      ? `${KARYA_SANDBOX_NOTICE} ${KARYA_NON_ESCROW_NOTICE}`
      : KARYA_NON_ESCROW_NOTICE,
    revision: row.revision,
    reviewReasonCode: includeReviewFeedback ? row.reviewReasonCode : null,
    reviewNote: includeReviewFeedback ? row.reviewNote : null,
    skills: row.skillRequirements.map((req) => ({
      skillCode: req.skill.code,
      skillName: req.skill.name,
      minLevel: req.minLevel,
    })),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class KaryaService {
  constructor(private readonly database: PrismaService) {}

  async listSkills(): Promise<SkillItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().skill.findMany({
        where: { active: true },
        orderBy: [{ name: 'asc' }],
        select: { id: true, code: true, name: true },
      });
      return rows;
    });
  }

  async listOpenJobs(query: KaryaJobsQueryDto): Promise<KaryaJobListEnvelopeDto> {
    const cursor = query.cursor ? decodeKaryaCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const now = new Date();
      const trimmedQ = query.q?.trim();
      const where: Prisma.JobWhereInput = {
        status: 'OPEN',
        fundingStatus: { in: ['CONFIRMED', 'SANDBOX_FUNDED'] },
        deadlineAt: { gt: now },
        partner: { status: 'VERIFIED' },
        ...(query.demoOnly !== undefined ? { demoOnly: query.demoOnly } : {}),
        ...(trimmedQ
          ? {
              AND: [
                {
                  OR: [
                    { title: { contains: trimmedQ, mode: 'insensitive' } },
                    { description: { contains: trimmedQ, mode: 'insensitive' } },
                  ],
                },
              ],
            }
          : {}),
        ...(query.skillCode
          ? {
              skillRequirements: {
                some: { skill: { code: query.skillCode.trim().toUpperCase() } },
              },
            }
          : {}),
        ...(cursor
          ? {
              OR: [
                { deadlineAt: { gt: cursor.ts } },
                { deadlineAt: cursor.ts, id: { gt: cursor.id } },
              ],
            }
          : {}),
      };

      const rows = await this.database.getClient().job.findMany({
        where,
        include: jobInclude,
        orderBy: [{ deadlineAt: 'asc' }, { id: 'asc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map((row) => toJobDto(row, now, false)),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeKaryaCursor({
                  ts: last.deadlineAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  async getOpenJob(jobId: string): Promise<KaryaJobItemDto> {
    return this.withDatabase(async () => {
      const now = new Date();
      const row = await this.database.getClient().job.findUnique({
        where: { id: jobId },
        include: jobInclude,
      });
      if (
        !row ||
        row.status !== 'OPEN' ||
        row.partner.status !== 'VERIFIED' ||
        row.fundingStatus === 'UNFUNDED'
      ) {
        throw new NotFoundException();
      }
      return toJobDto(row, now, false);
    });
  }

  async getMyPartnerProfile(ownerId: string): Promise<PartnerProfileDto> {
    return this.withDatabase(async () => {
      const row = await this.database.getClient().partner.findUnique({
        where: { ownerId },
        include: { owner: { select: { username: true } } },
      });
      if (!row) throw new NotFoundException();
      return toPartnerDto(row);
    });
  }

  async applyPartnerProfile(
    input: ApplyPartnerProfileDto,
    actor: KaryaActor,
    key: string,
  ): Promise<PartnerProfileDto> {
    const displayName = sanitizeKaryaText(input.displayName, 2, 120);
    const description = sanitizeKaryaText(input.description, 10, 1000);
    const demoOnly = input.demoOnly ?? true;
    const operation = 'karya_partner_apply';
    const requestHash = karyaRequestHash(operation, {
      displayName,
      description,
      demoOnly,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.partner.findUnique({
            where: { id: replay.resourceId },
            include: { owner: { select: { username: true } } },
          });
          if (!existing) throw new ConflictException();
          return toPartnerDto(existing);
        }

        const already = await tx.partner.findUnique({
          where: { ownerId: actor.profileId },
        });
        if (already) throw new ConflictException();

        const partnerId = randomUUID();
        const created = await tx.partner.create({
          data: {
            id: partnerId,
            ownerId: actor.profileId,
            displayName,
            description,
            demoOnly,
            status: 'PENDING',
          },
          include: { owner: { select: { username: true } } },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: partnerId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'PARTNER_APPLIED',
            entityType: 'partner',
            entityId: partnerId,
            requestId: actor.requestId,
            metadata: { status: 'PENDING', demoOnly },
            occurredAt: now,
          },
        });

        return toPartnerDto(created);
      }),
    );
  }

  async listPartnerJobs(
    ownerId: string,
    query: KaryaPageQueryDto,
  ): Promise<KaryaJobListEnvelopeDto> {
    const cursor = query.cursor ? decodeKaryaCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const partner = await client.partner.findUnique({
        where: { ownerId },
        select: { id: true },
      });
      if (!partner) throw new NotFoundException();

      const now = new Date();
      const rows = await client.job.findMany({
        where: {
          partnerId: partner.id,
          ...(cursor
            ? {
                OR: [
                  { createdAt: { lt: cursor.ts } },
                  { createdAt: cursor.ts, id: { lt: cursor.id } },
                ],
              }
            : {}),
        },
        include: jobInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map((row) => toJobDto(row, now, true)),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeKaryaCursor({
                  ts: last.createdAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  async getPartnerJob(ownerId: string, jobId: string): Promise<KaryaJobItemDto> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const partner = await client.partner.findUnique({
        where: { ownerId },
        select: { id: true },
      });
      if (!partner) throw new NotFoundException();

      const row = await client.job.findUnique({
        where: { id: jobId },
        include: jobInclude,
      });
      if (!row || row.partnerId !== partner.id) {
        throw new NotFoundException();
      }
      return toJobDto(row, new Date(), true);
    });
  }

  async createPartnerJob(
    input: CreatePartnerJobDto,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaJobItemDto> {
    const title = sanitizeKaryaText(input.title, 5, 160);
    const description = sanitizeKaryaText(input.description, 10, 2000);
    const instructions = sanitizeKaryaText(input.instructions, 10, 4000);
    const acceptanceCriteria = sanitizeKaryaText(input.acceptanceCriteria, 10, 2000);
    const paymentCommitment = sanitizeKaryaText(input.paymentCommitment, 5, 1000);
    const rewardIdr = parseRewardIdr(input.rewardIdr);
    const deadlineAt = this.parseFutureDeadline(input.deadlineAt);
    const revisionLimit = input.revisionLimit ?? 2;
    const skillInputs = input.skillRequirements ?? [];

    const operation = 'karya_job_create';
    const requestHash = karyaRequestHash(operation, {
      title,
      description,
      instructions,
      deliverableType: input.deliverableType,
      acceptanceCriteria,
      estimatedMinutes: input.estimatedMinutes,
      rewardIdr: rewardIdr.toString(),
      quota: input.quota,
      deadlineAt: deadlineAt.toISOString(),
      revisionLimit,
      paymentCommitment,
      demoOnly: input.demoOnly ?? true,
      skillInputs,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.job.findUnique({
            where: { id: replay.resourceId },
            include: jobInclude,
          });
          if (!existing) throw new ConflictException();
          return toJobDto(existing, now, true);
        }

        const partner = await tx.partner.findUnique({
          where: { ownerId: actor.profileId },
        });
        if (!partner || partner.status !== 'VERIFIED') {
          throw new ForbiddenException();
        }

        const resolvedSkills = await this.resolveSkillRequirements(tx, skillInputs);
        // Sandbox-only partners are always forced to create sandbox-only jobs.
        const effectiveDemoOnly = partner.demoOnly ? true : (input.demoOnly ?? true);
        const jobId = randomUUID();

        const created = await tx.job.create({
          data: {
            id: jobId,
            partnerId: partner.id,
            title,
            description,
            instructions,
            deliverableType: input.deliverableType,
            acceptanceCriteria,
            estimatedMinutes: input.estimatedMinutes,
            rewardIdr,
            quota: input.quota,
            deadlineAt,
            revisionLimit,
            paymentCommitment,
            fundingStatus: 'UNFUNDED',
            status: 'DRAFT',
            demoOnly: effectiveDemoOnly,
            ...(resolvedSkills.length > 0
              ? {
                  skillRequirements: {
                    create: resolvedSkills.map((s) => ({
                      skillId: s.skillId,
                      minLevel: s.minLevel,
                    })),
                  },
                }
              : {}),
          },
          include: jobInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: jobId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_JOB_DRAFT_CREATED',
            entityType: 'job',
            entityId: jobId,
            requestId: actor.requestId,
            metadata: {
              partnerId: partner.id,
              status: 'DRAFT',
              demoOnly: effectiveDemoOnly,
              quota: input.quota,
            },
            occurredAt: now,
          },
        });

        return toJobDto(created, now, true);
      }),
    );
  }

  async updatePartnerJob(
    jobId: string,
    input: UpdatePartnerJobDto,
    actor: KaryaActor,
  ): Promise<KaryaJobItemDto> {
    const patch: Prisma.JobUpdateInput = {
      revision: { increment: 1 },
    };
    if (input.title !== undefined) {
      patch.title = sanitizeKaryaText(input.title, 5, 160);
    }
    if (input.description !== undefined) {
      patch.description = sanitizeKaryaText(input.description, 10, 2000);
    }
    if (input.instructions !== undefined) {
      patch.instructions = sanitizeKaryaText(input.instructions, 10, 4000);
    }
    if (input.deliverableType !== undefined) {
      patch.deliverableType = input.deliverableType;
    }
    if (input.acceptanceCriteria !== undefined) {
      patch.acceptanceCriteria = sanitizeKaryaText(input.acceptanceCriteria, 10, 2000);
    }
    if (input.estimatedMinutes !== undefined) {
      patch.estimatedMinutes = input.estimatedMinutes;
    }
    if (input.rewardIdr !== undefined) {
      patch.rewardIdr = parseRewardIdr(input.rewardIdr);
    }
    if (input.quota !== undefined) {
      patch.quota = input.quota;
    }
    if (input.deadlineAt !== undefined) {
      patch.deadlineAt = this.parseFutureDeadline(input.deadlineAt);
    }
    if (input.revisionLimit !== undefined) {
      patch.revisionLimit = input.revisionLimit;
    }
    if (input.paymentCommitment !== undefined) {
      patch.paymentCommitment = sanitizeKaryaText(input.paymentCommitment, 5, 1000);
    }

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const locked = await this.lockJobWithPartner(tx, jobId);
        if (!locked || locked.partner_owner_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.partner_status !== 'VERIFIED') {
          throw new ForbiddenException();
        }
        if (locked.status !== 'DRAFT' || locked.revision !== input.revision) {
          throw new ConflictException();
        }

        if (input.skillRequirements !== undefined) {
          const resolved = await this.resolveSkillRequirements(
            tx,
            input.skillRequirements,
          );
          await tx.jobSkillRequirement.deleteMany({ where: { jobId } });
          if (resolved.length > 0) {
            await tx.jobSkillRequirement.createMany({
              data: resolved.map((s) => ({
                jobId,
                skillId: s.skillId,
                minLevel: s.minLevel,
              })),
            });
          }
        }

        const updated = await tx.job.update({
          where: { id: jobId },
          data: patch,
          include: jobInclude,
        });
        return toJobDto(updated, now, true);
      }),
    );
  }

  async submitJobForReview(
    jobId: string,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaJobItemDto> {
    const operation = 'karya_job_submit_review';
    const requestHash = karyaRequestHash(operation, { jobId });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.job.findUnique({
            where: { id: replay.resourceId },
            include: jobInclude,
          });
          if (!existing) throw new ConflictException();
          return toJobDto(existing, now, true);
        }

        const locked = await this.lockJobWithPartner(tx, jobId);
        if (!locked || locked.partner_owner_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.partner_status !== 'VERIFIED') {
          throw new ForbiddenException();
        }
        if (locked.status !== 'DRAFT') {
          throw new ConflictException();
        }
        if (locked.deadline_at.getTime() <= now.getTime()) {
          throw new UnprocessableEntityException();
        }

        const updated = await tx.job.update({
          where: { id: jobId },
          data: {
            status: 'REVIEW',
            reviewReasonCode: null,
            reviewNote: null,
          },
          include: jobInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: jobId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_JOB_SUBMITTED_FOR_REVIEW',
            entityType: 'job',
            entityId: jobId,
            requestId: actor.requestId,
            metadata: { oldStatus: 'DRAFT', newStatus: 'REVIEW' },
            occurredAt: now,
          },
        });

        return toJobDto(updated, now, true);
      }),
    );
  }

  async closePartnerJob(
    jobId: string,
    input: ClosePartnerJobDto,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaJobItemDto> {
    const operation = 'karya_job_close';
    const requestHash = karyaRequestHash(operation, {
      jobId,
      reasonCode: input.reasonCode,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.job.findUnique({
            where: { id: replay.resourceId },
            include: jobInclude,
          });
          if (!existing) throw new ConflictException();
          return toJobDto(existing, now, true);
        }

        const locked = await this.lockJobWithPartner(tx, jobId);
        if (!locked || locked.partner_owner_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.status === 'CLOSED' || locked.status === 'CANCELLED') {
          throw new ConflictException();
        }

        const nextStatus: JobStatus =
          locked.status === 'OPEN' ? 'CLOSED' : 'CANCELLED';
        const updated = await tx.job.update({
          where: { id: jobId },
          data: { status: nextStatus, reviewReasonCode: input.reasonCode },
          include: jobInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: jobId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: `KARYA_JOB_${nextStatus}`,
            entityType: 'job',
            entityId: jobId,
            requestId: actor.requestId,
            metadata: {
              oldStatus: locked.status,
              newStatus: nextStatus,
              reasonCode: input.reasonCode,
            },
            occurredAt: now,
          },
        });

        return toJobDto(updated, now, true);
      }),
    );
  }

  async listAdminPartners(
    query: AdminPartnersQueryDto,
  ): Promise<PartnerListEnvelopeDto> {
    const cursor = query.cursor ? decodeKaryaCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().partner.findMany({
        where: {
          ...(query.status ? { status: query.status } : {}),
          ...(cursor
            ? {
                OR: [
                  { createdAt: { lt: cursor.ts } },
                  { createdAt: cursor.ts, id: { lt: cursor.id } },
                ],
              }
            : {}),
        },
        include: { owner: { select: { username: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map(toPartnerDto),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeKaryaCursor({
                  ts: last.createdAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  async decidePartner(
    partnerId: string,
    input: AdminPartnerDecisionDto,
    actor: KaryaActor,
    key: string,
  ): Promise<PartnerProfileDto> {
    const operation = 'karya_admin_partner_decision';
    const requestHash = karyaRequestHash(operation, {
      partnerId,
      decision: input.decision,
      reasonCode: input.reasonCode,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.partner.findUnique({
            where: { id: replay.resourceId },
            include: { owner: { select: { username: true } } },
          });
          if (!existing) throw new ConflictException();
          return toPartnerDto(existing);
        }

        const rows = await tx.$queryRaw<LockedPartnerRow[]>`
          SELECT id, owner_id, status, demo_only
          FROM pulih_private.partners
          WHERE id = ${partnerId}::uuid
          FOR UPDATE
        `;
        const locked = rows[0];
        if (!locked) throw new NotFoundException();
        if (locked.owner_id === actor.profileId) {
          throw new ForbiddenException();
        }

        const nextStatus: PartnerStatus =
          input.decision === 'APPROVE' ? 'VERIFIED' : 'SUSPENDED';
        if (locked.status === nextStatus) {
          throw new ConflictException();
        }

        let closedJobsCount = 0;
        if (nextStatus === 'VERIFIED') {
          const partnerRole = await tx.role.findUnique({
            where: { code: 'PARTNER' },
            select: { id: true },
          });
          if (!partnerRole) throw new ServiceUnavailableException();
          await tx.userRole.upsert({
            where: {
              userId_roleId: {
                userId: locked.owner_id,
                roleId: partnerRole.id,
              },
            },
            update: { grantedBy: actor.profileId },
            create: {
              userId: locked.owner_id,
              roleId: partnerRole.id,
              grantedBy: actor.profileId,
            },
          });
        } else {
          const closed = await tx.job.updateMany({
            where: { partnerId, status: 'OPEN' },
            data: { status: 'CLOSED', reviewReasonCode: input.reasonCode },
          });
          closedJobsCount = closed.count;
        }

        const updated = await tx.partner.update({
          where: { id: partnerId },
          data: {
            status: nextStatus,
            reviewReasonCode: input.reasonCode,
            ...(nextStatus === 'VERIFIED'
              ? { verifiedBy: actor.profileId, verifiedAt: now }
              : {}),
          },
          include: { owner: { select: { username: true } } },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: partnerId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action:
              nextStatus === 'VERIFIED'
                ? 'PARTNER_VERIFIED'
                : 'PARTNER_SUSPENDED',
            entityType: 'partner',
            entityId: partnerId,
            requestId: actor.requestId,
            metadata: {
              ownerId: locked.owner_id,
              oldStatus: locked.status,
              newStatus: nextStatus,
              reasonCode: input.reasonCode,
              closedJobsCount,
            },
            occurredAt: now,
          },
        });

        return toPartnerDto(updated);
      }),
    );
  }

  async listAdminJobs(
    query: AdminJobsQueryDto,
  ): Promise<KaryaJobListEnvelopeDto> {
    const cursor = query.cursor ? decodeKaryaCursor(query.cursor) : null;
    const status = query.status ?? 'REVIEW';
    return this.withDatabase(async () => {
      const now = new Date();
      const rows = await this.database.getClient().job.findMany({
        where: {
          status,
          ...(cursor
            ? {
                OR: [
                  { createdAt: { lt: cursor.ts } },
                  { createdAt: cursor.ts, id: { lt: cursor.id } },
                ],
              }
            : {}),
        },
        include: jobInclude,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map((row) => toJobDto(row, now, true)),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeKaryaCursor({
                  ts: last.createdAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  async decideAdminJob(
    jobId: string,
    input: AdminJobDecisionDto,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaJobItemDto> {
    const note = input.note?.trim() || null;
    if (note && note.includes('\u0000')) {
      throw new UnprocessableEntityException();
    }
    const operation = 'karya_admin_job_decision';
    const requestHash = karyaRequestHash(operation, {
      jobId,
      decision: input.decision,
      fundingStatus: input.fundingStatus ?? null,
      reasonCode: input.reasonCode,
      note,
    });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.job.findUnique({
            where: { id: replay.resourceId },
            include: jobInclude,
          });
          if (!existing) throw new ConflictException();
          return toJobDto(existing, now, true);
        }

        const locked = await this.lockJobWithPartner(tx, jobId);
        if (!locked) throw new NotFoundException();
        if (locked.partner_owner_id === actor.profileId) {
          throw new ForbiddenException();
        }
        if (locked.status !== 'REVIEW') {
          throw new ConflictException();
        }

        let nextStatus: JobStatus;
        let nextFunding: JobFundingStatus = locked.funding_status;

        if (input.decision === 'APPROVE') {
          if (locked.partner_status !== 'VERIFIED') {
            throw new UnprocessableEntityException();
          }
          if (locked.deadline_at.getTime() <= now.getTime()) {
            throw new UnprocessableEntityException();
          }
          const targetFunding = input.fundingStatus ?? locked.funding_status;
          assertFundingPublishInvariant(
            locked.demo_only,
            locked.partner_demo_only,
            targetFunding,
          );
          nextStatus = 'OPEN';
          nextFunding = targetFunding;
        } else if (input.decision === 'REQUEST_CHANGES') {
          nextStatus = 'DRAFT';
        } else {
          nextStatus = 'CANCELLED';
        }

        const updated = await tx.job.update({
          where: { id: jobId },
          data: {
            status: nextStatus,
            fundingStatus: nextFunding,
            reviewedBy: actor.profileId,
            reviewedAt: now,
            reviewReasonCode: input.reasonCode,
            reviewNote: note,
          },
          include: jobInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: jobId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: `KARYA_JOB_ADMIN_${input.decision}`,
            entityType: 'job',
            entityId: jobId,
            requestId: actor.requestId,
            metadata: {
              oldStatus: locked.status,
              newStatus: nextStatus,
              oldFundingStatus: locked.funding_status,
              newFundingStatus: nextFunding,
              reasonCode: input.reasonCode,
              demoOnly: locked.demo_only,
            },
            occurredAt: now,
          },
        });

        return toJobDto(updated, now, true);
      }),
    );
  }

  async claimJob(
    jobId: string,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaAssignmentItemDto> {
    const operation = 'karya_job_claim';
    const requestHash = karyaRequestHash(operation, { jobId });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.jobAssignment.findUnique({
            where: { id: replay.resourceId },
            include: assignmentDetailInclude,
          });
          if (!existing) throw new ConflictException();
          return toAssignmentDto(existing, true);
        }

        const claimedRows = await tx.$queryRaw<ClaimedJobRow[]>`
          UPDATE pulih_private.jobs j
          SET claimed_count = j.claimed_count + 1, updated_at = CURRENT_TIMESTAMP
          FROM pulih_private.partners p
          WHERE j.id = ${jobId}::uuid
            AND p.id = j.partner_id
            AND p.status = 'VERIFIED'
            AND p.owner_id <> ${actor.profileId}::uuid
            AND j.status = 'OPEN'
            AND j.funding_status IN ('CONFIRMED', 'SANDBOX_FUNDED')
            AND j.deadline_at > CURRENT_TIMESTAMP
            AND j.claimed_count < j.quota
          RETURNING
            j.id,
            j.partner_id,
            j.title,
            j.instructions,
            j.deliverable_type,
            j.acceptance_criteria,
            j.reward_idr,
            j.deadline_at,
            j.revision_limit,
            j.payment_commitment,
            j.demo_only,
            j.funding_status,
            j.quota,
            j.claimed_count
        `;

        const claimed = claimedRows[0];
        if (!claimed) {
          const job = await tx.job.findUnique({
            where: { id: jobId },
            select: {
              id: true,
              status: true,
              partner: { select: { ownerId: true, status: true } },
            },
          });
          if (!job) throw new NotFoundException();
          if (job.partner.ownerId === actor.profileId) {
            throw new ForbiddenException();
          }
          throw new SlotUnavailableException();
        }

        const assignmentId = randomUUID();
        const created = await tx.jobAssignment.create({
          data: {
            id: assignmentId,
            jobId,
            workerId: actor.profileId,
            status: 'ASSIGNED',
            titleSnapshot: claimed.title,
            instructionsSnapshot: claimed.instructions,
            deliverableTypeSnapshot: claimed.deliverable_type,
            criteriaSnapshot: claimed.acceptance_criteria,
            rewardSnapshot: claimed.reward_idr,
            deadlineSnapshot: claimed.deadline_at,
            revisionLimitSnapshot: claimed.revision_limit,
            paymentCommitmentSnapshot: claimed.payment_commitment,
            demoOnlySnapshot: claimed.demo_only,
            fundingStatusSnapshot: claimed.funding_status,
            expiresAt: claimed.deadline_at,
            statusEvents: {
              create: {
                id: randomUUID(),
                actorId: actor.profileId,
                fromStatus: null,
                toStatus: 'ASSIGNED',
                reasonCode: 'JOB_CLAIMED',
              },
            },
          },
          include: assignmentDetailInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: assignmentId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_JOB_CLAIMED',
            entityType: 'job_assignment',
            entityId: assignmentId,
            requestId: actor.requestId,
            metadata: {
              jobId,
              partnerId: claimed.partner_id,
              claimedCount: claimed.claimed_count,
              quota: claimed.quota,
              demoOnly: claimed.demo_only,
              fundingStatus: claimed.funding_status,
            },
            occurredAt: now,
          },
        });

        return toAssignmentDto(created, true);
      }),
    );
  }

  async listAssignments(
    actor: KaryaActor,
    query: KaryaAssignmentsQueryDto,
  ): Promise<KaryaAssignmentListEnvelopeDto> {
    const cursor = query.cursor ? decodeKaryaCursor(query.cursor) : null;
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const wantsPartner =
        query.roleView === 'PARTNER' ||
        (!query.roleView &&
          actor.roles.includes('PARTNER') &&
          !actor.roles.includes('USER'));

      let scopeWhere: Prisma.JobAssignmentWhereInput;
      if (wantsPartner) {
        if (!actor.roles.includes('PARTNER')) {
          throw new ForbiddenException();
        }
        const partner = await client.partner.findUnique({
          where: { ownerId: actor.profileId },
          select: { id: true },
        });
        if (!partner) return { data: [] };
        scopeWhere = { job: { partnerId: partner.id } };
      } else {
        scopeWhere = { workerId: actor.profileId };
      }

      const rows = await client.jobAssignment.findMany({
        where: {
          ...scopeWhere,
          ...(query.jobId ? { jobId: query.jobId } : {}),
          ...(query.status ? { status: query.status } : {}),
          ...(cursor
            ? {
                OR: [
                  { assignedAt: { lt: cursor.ts } },
                  { assignedAt: cursor.ts, id: { lt: cursor.id } },
                ],
              }
            : {}),
        },
        include: assignmentInclude,
        orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map((row) => toAssignmentDto(row, false)),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: encodeKaryaCursor({
                  ts: last.assignedAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  async getAssignment(
    assignmentId: string,
    actor: KaryaActor,
  ): Promise<KaryaAssignmentItemDto> {
    return this.withDatabase(async () => {
      const row = await this.database.getClient().jobAssignment.findUnique({
        where: { id: assignmentId },
        include: assignmentDetailInclude,
      });
      if (!row) throw new NotFoundException();
      const isWorker = row.workerId === actor.profileId;
      const isPartnerOwner = row.job.partner.ownerId === actor.profileId;
      if (!isWorker && !isPartnerOwner) {
        throw new NotFoundException();
      }
      return toAssignmentDto(row, true);
    });
  }

  async startAssignment(
    assignmentId: string,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaAssignmentItemDto> {
    const operation = 'karya_assignment_start';
    const requestHash = karyaRequestHash(operation, { assignmentId });

    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const now = new Date();
        const replay = await this.findIdempotentReplay(
          tx,
          actor.profileId,
          key,
          operation,
          requestHash,
          now,
        );
        if (replay) {
          const existing = await tx.jobAssignment.findUnique({
            where: { id: replay.resourceId },
            include: assignmentDetailInclude,
          });
          if (!existing) throw new ConflictException();
          return toAssignmentDto(existing, true);
        }

        const rows = await tx.$queryRaw<LockedAssignmentRow[]>`
          SELECT id, job_id, worker_id, status, deadline_snapshot
          FROM pulih_private.job_assignments
          WHERE id = ${assignmentId}::uuid
          FOR UPDATE
        `;
        const locked = rows[0];
        if (!locked || locked.worker_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.status !== 'ASSIGNED') {
          throw new ConflictException();
        }
        if (locked.deadline_snapshot.getTime() <= now.getTime()) {
          throw new UnprocessableEntityException();
        }

        const updated = await tx.jobAssignment.update({
          where: { id: assignmentId },
          data: { status: 'IN_PROGRESS', startedAt: now },
          include: assignmentDetailInclude,
        });

        await tx.jobStatusEvent.create({
          data: {
            id: randomUUID(),
            assignmentId,
            actorId: actor.profileId,
            fromStatus: 'ASSIGNED',
            toStatus: 'IN_PROGRESS',
            reasonCode: 'WORKER_STARTED',
          },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: assignmentId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_ASSIGNMENT_STARTED',
            entityType: 'job_assignment',
            entityId: assignmentId,
            requestId: actor.requestId,
            metadata: {
              jobId: locked.job_id,
              oldStatus: 'ASSIGNED',
              newStatus: 'IN_PROGRESS',
            },
            occurredAt: now,
          },
        });

        return toAssignmentDto(updated, true);
      }),
    );
  }

  private parseFutureDeadline(raw: string): Date {
    const deadline = new Date(raw);
    if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      throw new UnprocessableEntityException();
    }
    return deadline;
  }

  private async resolveSkillRequirements(
    tx: Prisma.TransactionClient,
    inputs: SkillRequirementInputDto[],
  ): Promise<Array<{ skillId: string; minLevel: number }>> {
    if (inputs.length === 0) return [];
    const normalized = new Map<string, number>();
    for (const item of inputs) {
      normalized.set(item.skillCode.trim().toUpperCase(), item.minLevel ?? 1);
    }
    const codes = [...normalized.keys()];
    const skills = await tx.skill.findMany({
      where: { code: { in: codes }, active: true },
      select: { id: true, code: true },
    });
    if (skills.length !== codes.length) {
      throw new UnprocessableEntityException();
    }
    return skills.map((skill) => ({
      skillId: skill.id,
      minLevel: normalized.get(skill.code) ?? 1,
    }));
  }

  private async lockJobWithPartner(
    tx: Prisma.TransactionClient,
    jobId: string,
  ): Promise<LockedJobRow | null> {
    const rows = await tx.$queryRaw<LockedJobRow[]>`
      SELECT
        j.id,
        j.partner_id,
        p.owner_id AS partner_owner_id,
        p.status AS partner_status,
        p.demo_only AS partner_demo_only,
        j.status,
        j.funding_status,
        j.demo_only,
        j.deadline_at,
        j.revision
      FROM pulih_private.jobs j
      INNER JOIN pulih_private.partners p ON p.id = j.partner_id
      WHERE j.id = ${jobId}::uuid
      FOR UPDATE OF j, p
    `;
    return rows[0] ?? null;
  }

  private async findIdempotentReplay(
    tx: Prisma.TransactionClient,
    userId: string,
    key: string,
    operation: string,
    requestHash: string,
    now: Date,
  ): Promise<{ resourceId: string } | null> {
    await tx.idempotencyKey.deleteMany({
      where: { userId, key, operation, expiresAt: { lte: now } },
    });
    const existing = await tx.idempotencyKey.findUnique({
      where: { userId_operation_key: { userId, operation, key } },
    });
    if (!existing) return null;
    if (existing.requestHash !== requestHash) {
      throw new ConflictException();
    }
    return { resourceId: existing.resourceId };
  }

  private async withDatabase<T>(action: () => Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        throw new ConflictException();
      }
      throw new ServiceUnavailableException();
    }
  }
}
