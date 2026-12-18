import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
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
  JobDisputeStatus,
  JobFundingStatus,
  JobPaymentStatus,
  JobReviewDecision,
  JobStatus,
  PartnerStatus,
} from '../../generated/prisma/enums.js';
import {
  KaryaLevelRequiredException,
  SlotUnavailableException,
  TooManyRequestsException,
} from '../../common/api-exception.filter.js';
import { PrismaService } from '../database/prisma.service.js';
import { emitNeutralNotification } from '../notifications/notifications-rules.js';
import { mayClaimKaryaJob, resolveKaryaLevel } from './karya-level.js';
import {
  ALLOWED_PAYMENT_PROOF_MIMES,
  assertDeliverableRequirements,
  assertFundingPublishInvariant,
  buildPrivateObjectKey,
  decodeKaryaCursor,
  encodeKaryaCursor,
  fundingLabelOf,
  KARYA_NON_ESCROW_NOTICE,
  KARYA_SANDBOX_NOTICE,
  karyaRequestHash,
  MAX_PAYMENT_PROOF_BYTES,
  MAX_SUBMISSION_FILE_BYTES,
  parseRewardIdr,
  sanitizeKaryaText,
  sanitizePlainText,
  sanitizeUploadFileName,
  submissionAllowedMimes,
  UPLOAD_SIGN_RATE_LIMIT_MAX,
  UPLOAD_SIGN_RATE_LIMIT_WINDOW_MS,
  validatePaymentProofObjectKey,
  validateSubmissionFiles,
  validateUploadRequest,
} from './karya-rules.js';
import {
  computeJobSkillMatch,
  MAX_SELF_DECLARED_SKILL_LEVEL,
  resolveVerifiedWorkLevel,
} from './karya-skills-rules.js';
import type {
  AdminDisputeItemDto,
  AssignmentStage,
  AdminDisputeListEnvelopeDto,
  AdminDisputesQueryDto,
  AdminJobDecisionDto,
  AdminJobsQueryDto,
  AdminPartnerDecisionDto,
  AdminPartnersQueryDto,
  ApplyPartnerProfileDto,
  ClosePartnerJobDto,
  CreatePartnerJobDto,
  CreateSubmissionDto,
  DeleteUserSkillResultDto,
  JobDisputeItemDto,
  KaryaAssignmentItemDto,
  KaryaAssignmentListEnvelopeDto,
  KaryaAssignmentsQueryDto,
  KaryaEarningsDto,
  KaryaLevelDto,
  KaryaJobItemDto,
  KaryaJobListEnvelopeDto,
  KaryaJobsQueryDto,
  KaryaImageKind,
  OpenDisputeDto,
  PartnerDashboardSummaryDto,
  PartnerListEnvelopeDto,
  PartnerJobsQueryDto,
  PartnerProfileDto,
  ResolveDisputeDto,
  ReviewSubmissionDto,
  SignDownloadDto,
  SignedDownloadDto,
  SignedUploadDto,
  SaveKaryaSkillDto,
  SaveSkillCategoryDto,
  SkillCatalogDto,
  SignUploadDto,
  UploadKaryaImageDto,
  SkillItemDto,
  SkillRequirementInputDto,
  SubmitPaymentProofDto,
  UpdatePartnerJobDto,
  UpsertUserSkillDto,
  UserSkillItemDto,
} from './karya.dto.js';

const assignmentStageStatuses: Record<AssignmentStage, JobAssignmentStatus[]> = {
  ACTIVE: ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED', 'APPROVED', 'AWAITING_PAYMENT', 'PROOF_SUBMITTED', 'DISPUTED'],
  REVIEW: ['SUBMITTED', 'UNDER_REVIEW'],
  COMPLETE: ['PAID', 'CANCELLED', 'EXPIRED'],
};
import {
  MAX_SIGNED_DOWNLOAD_TTL_SECONDS,
  StorageService,
} from './storage.service.js';

import { buildKaryaImageKey, karyaImageMatchesMime, KARYA_IMAGE_MIMES, MAX_KARYA_IMAGE_BYTES, validateKaryaImageKey, validateKaryaImageUpload } from './karya-image.js';

const idempotencyLifetime = 86_400_000;
const karyaLevelProfileSelect = {
  showKaryaLevel: true,
  _count: { select: { dailyCheckins: true, jobAssignments: { where: { status: 'PAID' } } } },
} satisfies Prisma.ProfileSelect;

function toKaryaLevelDto(profile: Prisma.ProfileGetPayload<{ select: typeof karyaLevelProfileSelect }>): KaryaLevelDto {
  return {
    ...resolveKaryaLevel(profile._count.dailyCheckins),
    completedAssignments: profile._count.jobAssignments,
    showInCommunity: profile.showKaryaLevel,
  };
}

export interface KaryaActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

interface PartnerRow {
  logoObjectKey?: string | null;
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
  coverObjectKey?: string | null;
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
    ownerId: string;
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
  cover_object_key?: string | null;
  partner_id: string;
  partner_owner_id: string;
  partner_status: PartnerStatus;
  partner_demo_only: boolean;
  status: JobStatus;
  funding_status: JobFundingStatus;
  demo_only: boolean;
  deadline_at: Date;
  claimed_count: number;
  revision: number;
  reviewed_at?: Date | null;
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

interface LockedAssignmentFullRow {
  id: string;
  job_id: string;
  worker_id: string;
  partner_id: string;
  partner_owner_id: string;
  status: JobAssignmentStatus;
  deliverable_type_snapshot: JobDeliverableType;
  reward_snapshot: bigint;
  deadline_snapshot: Date;
  revision_limit_snapshot: number;
  revisions_used: number;
  started_at: Date | null;
}

interface LockedDisputeRow {
  id: string;
  assignment_id: string;
  opened_by: string;
  previous_status: JobAssignmentStatus;
  status: JobDisputeStatus;
  assignment_status: JobAssignmentStatus;
  worker_id: string;
  partner_owner_id: string;
  reward_snapshot: bigint;
}

interface DisputeRow {
  id: string;
  assignmentId: string;
  openedBy: string;
  previousStatus: JobAssignmentStatus;
  reason: string;
  status: JobDisputeStatus;
  resolution: string | null;
  resolvedBy: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  opener: { username: string };
}

interface AdminDisputeRow extends DisputeRow {
  assignment: {
    id: string;
    jobId: string;
    titleSnapshot: string;
    status: JobAssignmentStatus;
    workerId: string;
    rewardSnapshot: bigint;
    demoOnlySnapshot: boolean;
    worker: { username: string };
    job: {
      partnerId: string;
      partner: {
        id: string;
        ownerId: string;
        displayName: string;
      };
    };
  };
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
  submissions?: Array<{
    id: string;
    version: number;
    textBody: string | null;
    submittedAt: Date;
    files: Array<{
      id: string;
      objectKey: string;
      mime: string;
      sizeBytes: bigint;
    }>;
    review: {
      id: string;
      reviewerId: string;
      decision: JobReviewDecision;
      reason: string | null;
      createdAt: Date;
    } | null;
  }>;
  payment?: {
    id: string;
    amountIdr: bigint;
    status: JobPaymentStatus;
    proofObjectKey: string | null;
    paidClaimedAt: Date | null;
    confirmedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  } | null;
  disputes?: DisputeRow[];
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

const disputeBaseInclude = {
  opener: { select: { username: true } },
} satisfies Prisma.JobDisputeInclude;

const adminDisputeInclude = {
  opener: { select: { username: true } },
  assignment: {
    select: {
      id: true,
      jobId: true,
      titleSnapshot: true,
      status: true,
      workerId: true,
      rewardSnapshot: true,
      demoOnlySnapshot: true,
      worker: { select: { username: true } },
      job: {
        select: {
          partnerId: true,
          partner: {
            select: {
              id: true,
              ownerId: true,
              displayName: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.JobDisputeInclude;

const assignmentDetailInclude = {
  ...assignmentInclude,
  statusEvents: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  submissions: {
    orderBy: [{ version: 'desc' }],
    include: {
      files: { orderBy: [{ id: 'asc' }] },
      review: true,
    },
  },
  payment: true,
  disputes: {
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    include: disputeBaseInclude,
  },
} satisfies Prisma.JobAssignmentInclude;

const disputableStatuses = new Set<JobAssignmentStatus>([
  'SUBMITTED',
  'UNDER_REVIEW',
  'REVISION_REQUESTED',
  'AWAITING_PAYMENT',
  'PROOF_SUBMITTED',
]);

function toDisputeDto(row: DisputeRow): JobDisputeItemDto {
  return {
    id: row.id,
    assignmentId: row.assignmentId,
    openedBy: row.openedBy,
    openedByUsername: row.opener.username,
    previousStatus: row.previousStatus,
    reason: row.reason,
    status: row.status,
    resolution: row.resolution,
    resolvedBy: row.resolvedBy,
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toAdminDisputeDto(row: AdminDisputeRow): AdminDisputeItemDto {
  const base = toDisputeDto(row);
  return {
    id: base.id,
    assignmentId: base.assignmentId,
    openedBy: base.openedBy,
    openedByUsername: base.openedByUsername,
    previousStatus: base.previousStatus,
    reason: base.reason,
    status: base.status,
    resolution: base.resolution,
    resolvedBy: base.resolvedBy,
    resolvedAt: base.resolvedAt,
    createdAt: base.createdAt,
    updatedAt: base.updatedAt,
    jobId: row.assignment.jobId,
    jobTitle: row.assignment.titleSnapshot,
    assignmentStatus: row.assignment.status,
    workerUsername: row.assignment.worker.username,
    partnerDisplayName: row.assignment.job.partner.displayName,
    rewardSnapshot: row.assignment.rewardSnapshot.toString(),
    demoOnlySnapshot: row.assignment.demoOnlySnapshot,
  };
}

function toAssignmentDto(
  row: AssignmentRow,
  includeDetails: boolean,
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
    ...(includeDetails && row.statusEvents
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
    ...(includeDetails && row.submissions !== undefined
      ? {
          submissions: row.submissions.map((sub) => ({
            id: sub.id,
            version: sub.version,
            textBody: sub.textBody,
            submittedAt: sub.submittedAt.toISOString(),
            files: sub.files.map((f) => ({
              id: f.id,
              objectKey: f.objectKey,
              mime: f.mime,
              sizeBytes: f.sizeBytes.toString(),
            })),
            review: sub.review
              ? {
                  id: sub.review.id,
                  reviewerId: sub.review.reviewerId,
                  decision: sub.review.decision,
                  reason: sub.review.reason,
                  createdAt: sub.review.createdAt.toISOString(),
                }
              : null,
          })),
        }
      : {}),
    ...(includeDetails && row.payment !== undefined
      ? {
          payment: row.payment
            ? {
                id: row.payment.id,
                amountIdr: row.payment.amountIdr.toString(),
                status: row.payment.status,
                proofObjectKey: row.payment.proofObjectKey,
                paidClaimedAt: row.payment.paidClaimedAt
                  ? row.payment.paidClaimedAt.toISOString()
                  : null,
                confirmedAt: row.payment.confirmedAt
                  ? row.payment.confirmedAt.toISOString()
                  : null,
                createdAt: row.payment.createdAt.toISOString(),
                updatedAt: row.payment.updatedAt.toISOString(),
              }
            : null,
        }
      : {}),
    ...(includeDetails && row.disputes !== undefined
      ? {
          disputes: row.disputes.map(toDisputeDto),
        }
      : {}),
  };
}

const jobInclude = {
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
    ...(row.logoObjectKey ? { hasLogo: true } : {}),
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

function toJobDto(
  row: JobRow,
  now: Date,
  includeReviewFeedback: boolean,
  userSkillLevels?: ReadonlyMap<string, number>,
  viewerId?: string,
): KaryaJobItemDto {
  const ownedByViewer = viewerId !== undefined && row.partner.ownerId === viewerId;
  const remainingSlots = Math.max(0, row.quota - row.claimedCount);
  const isClaimable =
    !ownedByViewer &&
    row.status === 'OPEN' &&
    row.partner.status === 'VERIFIED' &&
    (row.fundingStatus === 'CONFIRMED' ||
      row.fundingStatus === 'SANDBOX_FUNDED') &&
    row.deadlineAt.getTime() > now.getTime() &&
    remainingSlots > 0;
  const skills = row.skillRequirements.map((req) => ({
    skillCode: req.skill.code,
    skillName: req.skill.name,
    minLevel: req.minLevel,
  }));

  return {
    id: row.id,
    partnerId: row.partnerId,
    ...(row.coverObjectKey ? { hasCover: true } : {}),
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
    ...(ownedByViewer ? { ownedByViewer: true } : {}),
    nonEscrowNotice: row.demoOnly
      ? `${KARYA_SANDBOX_NOTICE} ${KARYA_NON_ESCROW_NOTICE}`
      : KARYA_NON_ESCROW_NOTICE,
    revision: row.revision,
    reviewReasonCode: includeReviewFeedback ? row.reviewReasonCode : null,
    reviewNote: includeReviewFeedback ? row.reviewNote : null,
    skills,
    ...(userSkillLevels !== undefined
      ? { skillMatch: computeJobSkillMatch(skills, userSkillLevels) }
      : {}),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

interface LockedAssignmentPaymentRow {
  id: string;
  job_id: string;
  worker_id: string;
  partner_id: string;
  partner_owner_id: string;
  status: JobAssignmentStatus;
  reward_snapshot: bigint;
  payment_id: string | null;
  payment_amount_idr: bigint | null;
  payment_status: JobPaymentStatus | null;
}

@Injectable()
export class KaryaService {
  constructor(
    private readonly database: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async listSkills(): Promise<SkillItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().skill.findMany({
        where: { active: true },
        orderBy: [{ name: 'asc' }],
        select: { id: true, code: true, name: true, category: { select: { name: true } } },
      });
      return rows.map(({ category, ...skill }) => ({ ...skill, ...(category ? { category: category.name } : {}) }));
    });
  }

  async getSkillCatalog(): Promise<SkillCatalogDto> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const [categories, skills] = await client.$transaction([
        client.skillCategory.findMany({ select: { code: true, name: true }, orderBy: { name: 'asc' } }),
        client.skill.findMany({ include: { category: true }, orderBy: { name: 'asc' } }),
      ]);
      return {
        categories,
        skills: skills.map(({ id, code, name, active, category }) => ({
          id, code, name, active, categoryCode: category?.code ?? null,
          ...(category ? { category: category.name } : {}),
        })),
      };
    });
  }

  async saveSkillCategory(code: string, input: SaveSkillCategoryDto, actor: KaryaActor): Promise<void> {
    if (!/^[A-Z][A-Z0-9_]{1,47}$/.test(code)) throw new BadRequestException();
    const name = sanitizePlainText(input.name, 2, 100);
    await this.withDatabase(() => this.database.getClient().$transaction(async (tx) => {
      const category = await tx.skillCategory.upsert({ where: { code }, create: { code, name }, update: { name } });
      await tx.auditLog.create({ data: {
        actorId: actor.profileId, action: 'KARYA_SKILL_CATEGORY_SAVED', entityType: 'skill_category',
        entityId: category.id, requestId: actor.requestId, metadata: { code }, occurredAt: new Date(),
      } });
    }));
  }

  async saveSkill(code: string, input: SaveKaryaSkillDto, actor: KaryaActor): Promise<void> {
    if (!/^[A-Z][A-Z0-9_]{1,47}$/.test(code)) throw new BadRequestException();
    const name = sanitizePlainText(input.name, 2, 100);
    await this.withDatabase(() => this.database.getClient().$transaction(async (tx) => {
      const category = await tx.skillCategory.findUnique({ where: { code: input.categoryCode }, select: { id: true } });
      if (!category) throw new NotFoundException();
      const changes = { name, active: input.active, categoryId: category.id };
      const skill = await tx.skill.upsert({ where: { code }, create: { code, ...changes }, update: changes });
      await tx.auditLog.create({ data: {
        actorId: actor.profileId, action: 'KARYA_SKILL_SAVED', entityType: 'skill',
        entityId: skill.id, requestId: actor.requestId, metadata: { code, active: input.active, categoryCode: input.categoryCode }, occurredAt: new Date(),
      } });
    }));
  }

  async getLevel(userId: string): Promise<KaryaLevelDto> {
    return this.withDatabase(async () => {
      const profile = await this.database.getClient().profile.findUnique({
        where: { id: userId },
        select: karyaLevelProfileSelect,
      });
      if (!profile) throw new NotFoundException();
      return toKaryaLevelDto(profile);
    });
  }

  async setLevelVisibility(userId: string, showInCommunity: boolean): Promise<KaryaLevelDto> {
    return this.withDatabase(async () => {
      const profile = await this.database.getClient().profile.update({
        where: { id: userId },
        data: { showKaryaLevel: showInCommunity },
        select: karyaLevelProfileSelect,
      });
      return toKaryaLevelDto(profile);
    });
  }

  async getEarnings(userId: string): Promise<KaryaEarningsDto> {
    const { _sum } = await this.withDatabase(() => this.database.getClient().jobPayment.aggregate({
      where: {
        receiverId: userId,
        status: 'CONFIRMED',
        confirmedAt: { not: null },
        assignment: { workerId: userId, demoOnlySnapshot: false, fundingStatusSnapshot: 'CONFIRMED' },
      },
      _sum: { amountIdr: true },
    }));
    return { confirmedIncomeIdr: (_sum.amountIdr ?? 0n).toString() };
  }

  async listMySkills(actor: KaryaActor): Promise<UserSkillItemDto[]> {
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().userSkill.findMany({
        where: { userId: actor.profileId },
        include: {
          skill: { select: { id: true, code: true, name: true } },
        },
        orderBy: [{ skill: { code: 'asc' } }],
      });
      return rows.map((row) => ({
        skillId: row.skill.id,
        skillCode: row.skill.code,
        skillName: row.skill.name,
        level: row.level,
        source: row.source,
        verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
        updatedAt: row.updatedAt.toISOString(),
      }));
    });
  }

  async upsertMySkill(
    rawSkillCode: string,
    input: UpsertUserSkillDto,
    actor: KaryaActor,
  ): Promise<UserSkillItemDto> {
    const skillCode = rawSkillCode.trim().toUpperCase();
    if (!skillCode || skillCode.length > 48) {
      throw new NotFoundException();
    }
    if (
      !Number.isInteger(input.level) ||
      input.level < 1 ||
      input.level > MAX_SELF_DECLARED_SKILL_LEVEL
    ) {
      throw new UnprocessableEntityException();
    }
    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const skill = await tx.skill.findUnique({
          where: { code: skillCode },
          select: { id: true, code: true, name: true, active: true },
        });
        if (!skill || !skill.active) {
          throw new NotFoundException();
        }
        const existing = await tx.userSkill.findUnique({
          where: {
            userId_skillId: { userId: actor.profileId, skillId: skill.id },
          },
        });
        if (existing && existing.source !== 'SELF_DECLARED') {
          throw new ConflictException();
        }
        const saved = await tx.userSkill.upsert({
          where: {
            userId_skillId: { userId: actor.profileId, skillId: skill.id },
          },
          create: {
            userId: actor.profileId,
            skillId: skill.id,
            level: input.level,
            source: 'SELF_DECLARED',
            verifiedAt: null,
          },
          update: {
            level: input.level,
            source: 'SELF_DECLARED',
            verifiedAt: null,
          },
        });
        return {
          skillId: skill.id,
          skillCode: skill.code,
          skillName: skill.name,
          level: saved.level,
          source: saved.source,
          verifiedAt: saved.verifiedAt ? saved.verifiedAt.toISOString() : null,
          updatedAt: saved.updatedAt.toISOString(),
        };
      }),
    );
  }

  async deleteMySkill(
    rawSkillCode: string,
    actor: KaryaActor,
  ): Promise<DeleteUserSkillResultDto> {
    const skillCode = rawSkillCode.trim().toUpperCase();
    if (!skillCode || skillCode.length > 48) {
      throw new NotFoundException();
    }
    return this.withDatabase(() =>
      this.database.getClient().$transaction(async (tx) => {
        const skill = await tx.skill.findUnique({
          where: { code: skillCode },
          select: { id: true, code: true },
        });
        if (!skill) {
          throw new NotFoundException();
        }
        const existing = await tx.userSkill.findUnique({
          where: {
            userId_skillId: { userId: actor.profileId, skillId: skill.id },
          },
        });
        if (!existing) {
          throw new NotFoundException();
        }
        if (existing.source !== 'SELF_DECLARED') {
          throw new ConflictException();
        }
        await tx.userSkill.delete({
          where: {
            userId_skillId: { userId: actor.profileId, skillId: skill.id },
          },
        });
        return { deleted: true, skillCode: skill.code };
      }),
    );
  }

  async listOpenJobs(
    query: KaryaJobsQueryDto,
    userId?: string,
  ): Promise<KaryaJobListEnvelopeDto> {
    const sort = query.sort;
    const cursor = query.cursor && !sort ? decodeKaryaCursor(query.cursor) : null;
    const sortedCursor = query.cursor && sort ? query.cursor.split(':') : null;
    if (sortedCursor && (sortedCursor.length !== 2 || sortedCursor[0] !== sort || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(sortedCursor[1]))) {
      throw new BadRequestException();
    }
    const orders: Record<NonNullable<typeof sort>, Prisma.JobOrderByWithRelationInput[]> = {
      NEWEST: [{ createdAt: 'desc' }, { id: 'desc' }],
      OLDEST: [{ createdAt: 'asc' }, { id: 'asc' }],
      PRICE_ASC: [{ demoOnly: 'asc' }, { rewardIdr: 'asc' }, { id: 'asc' }],
      PRICE_DESC: [{ demoOnly: 'asc' }, { rewardIdr: 'desc' }, { id: 'asc' }],
      DURATION_ASC: [{ estimatedMinutes: 'asc' }, { id: 'asc' }],
      DURATION_DESC: [{ estimatedMinutes: 'desc' }, { id: 'asc' }],
    };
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
        orderBy: sort ? orders[sort] : [{ deadlineAt: 'asc' }, { id: 'asc' }],
        ...(sortedCursor ? { cursor: { id: sortedCursor[1] }, skip: 1 } : {}),
        take: query.limit + 1,
      });

      const userSkillLevels = await this.loadUserSkillLevelMap(userId);
      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map((row) => toJobDto(row, now, false, userSkillLevels, userId)),
        ...(hasMore && last
          ? {
              meta: {
                nextCursor: sort ? `${sort}:${last.id}` : encodeKaryaCursor({
                  ts: last.deadlineAt,
                  id: last.id,
                }),
              },
            }
          : {}),
      };
    });
  }

  async getOpenJob(jobId: string, userId?: string): Promise<KaryaJobItemDto> {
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
      const userSkillLevels = await this.loadUserSkillLevelMap(userId);
      return toJobDto(row, now, false, userSkillLevels, userId);
    });
  }

  private async loadUserSkillLevelMap(
    userId?: string,
  ): Promise<ReadonlyMap<string, number> | undefined> {
    if (!userId) return undefined;
    const client = this.database.getClient();
    if (!client.userSkill) return new Map();
    const rows = await client.userSkill.findMany({
      where: { userId },
      select: {
        level: true,
        skill: { select: { code: true } },
      },
    });
    const levels = new Map<string, number>();
    for (const row of rows) {
      levels.set(row.skill.code, row.level);
    }
    return levels;
  }

  private async promoteSkillsFromPaidJob(
    tx: Prisma.TransactionClient,
    jobId: string,
    workerId: string,
    now: Date,
  ): Promise<void> {
    if (!tx.jobSkillRequirement || !tx.userSkill) return;
    const requirements = await tx.jobSkillRequirement.findMany({
      where: { jobId },
      select: { skillId: true, minLevel: true },
    });
    for (const req of requirements) {
      const existing = await tx.userSkill.findUnique({
        where: {
          userId_skillId: { userId: workerId, skillId: req.skillId },
        },
        select: { level: true, source: true, verifiedAt: true },
      });
      const resolved = resolveVerifiedWorkLevel(existing, req.minLevel, now);
      await tx.userSkill.upsert({
        where: {
          userId_skillId: { userId: workerId, skillId: req.skillId },
        },
        create: {
          userId: workerId,
          skillId: req.skillId,
          level: resolved.level,
          source: resolved.source,
          verifiedAt: resolved.verifiedAt,
        },
        update: {
          level: resolved.level,
          source: resolved.source,
          verifiedAt: resolved.verifiedAt,
        },
      });
    }
  }

  async uploadKaryaImage(
    input: UploadKaryaImageDto,
    file: { buffer: Buffer; mimetype: string } | undefined,
    actor: KaryaActor,
  ): Promise<{ objectKey: string }> {
    if (!file) throw new UnprocessableEntityException();
    const { buffer, mimetype } = file;
    const sizeBytes = buffer.byteLength;
    const extension = validateKaryaImageUpload(mimetype, sizeBytes);
    if (!karyaImageMatchesMime(buffer, mimetype)) throw new UnprocessableEntityException();

    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const audit = await client.auditLog.count({
        where: {
          actorId: actor.profileId,
          action: 'KARYA_IMAGE_UPLOADED',
          occurredAt: { gte: new Date(Date.now() - UPLOAD_SIGN_RATE_LIMIT_WINDOW_MS) },
        },
      });
      if (audit >= UPLOAD_SIGN_RATE_LIMIT_MAX) throw new TooManyRequestsException();
      if (input.kind === 'JOB_COVER') {
        const partner = await client.partner.findUnique({
          where: { ownerId: actor.profileId },
          select: { status: true },
        });
        if (!actor.roles.includes('PARTNER') || partner?.status !== 'VERIFIED') {
          throw new ForbiddenException();
        }
      }

      const objectKey = buildKaryaImageKey(actor.profileId, input.kind, extension);
      await this.storage.storeKaryaImage(objectKey, buffer, mimetype);
      await client.auditLog.create({
        data: {
          actorId: actor.profileId,
          action: 'KARYA_IMAGE_UPLOADED',
          entityType: 'profile',
          entityId: actor.profileId,
          requestId: actor.requestId,
          metadata: { kind: input.kind, sizeBytes },
          occurredAt: new Date(),
        },
      });
      return { objectKey };
    });
  }

  async signPartnerLogo(ownerId: string): Promise<SignedDownloadDto> {
    const partner = await this.withDatabase(() => this.database.getClient().partner.findUnique({
      where: { ownerId },
      select: { logoObjectKey: true },
    }));
    if (!partner?.logoObjectKey) throw new NotFoundException();
    return this.storage.createSignedDownloadUrl(partner.logoObjectKey);
  }

  async updatePartnerLogo(logoObjectKey: string, actor: KaryaActor): Promise<PartnerProfileDto> {
    await this.assertKaryaImage(logoObjectKey, 'PARTNER_LOGO', actor.profileId);
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const existing = await client.partner.findUnique({ where: { ownerId: actor.profileId } });
      if (!existing) throw new NotFoundException();
      const row = await client.$transaction(async (tx) => {
        const updated = await tx.partner.update({
          where: { ownerId: actor.profileId },
          data: { logoObjectKey },
          include: { owner: { select: { username: true } } },
        });
        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'PARTNER_LOGO_UPDATED',
            entityType: 'partner',
            entityId: updated.id,
            requestId: actor.requestId,
            metadata: {},
            occurredAt: new Date(),
          },
        });
        return updated;
      });
      return toPartnerDto(row);
    });
  }

  async signJobCover(jobId: string, actor: KaryaActor): Promise<SignedDownloadDto> {
    const job = await this.withDatabase(() => this.database.getClient().job.findUnique({
      where: { id: jobId },
      select: {
        coverObjectKey: true,
        status: true,
        fundingStatus: true,
        partner: { select: { ownerId: true, status: true } },
      },
    }));
    if (!job?.coverObjectKey) throw new NotFoundException();
    const isOwner = actor.roles.includes('PARTNER') && job.partner.ownerId === actor.profileId;
    const isPublic = job.status === 'OPEN' && job.partner.status === 'VERIFIED' && job.fundingStatus !== 'UNFUNDED';
    if (!isOwner && !actor.roles.includes('ADMIN') && !(isPublic && actor.roles.includes('USER'))) {
      throw new NotFoundException();
    }
    return this.storage.createSignedDownloadUrl(job.coverObjectKey);
  }

  private async assertKaryaImage(key: string, kind: KaryaImageKind, ownerId: string): Promise<void> {
    const mime = validateKaryaImageKey(key, ownerId, kind);
    await this.storage.assertObjectValid(key, {
      maxBytes: MAX_KARYA_IMAGE_BYTES,
      allowedMimes: KARYA_IMAGE_MIMES,
      expectedMime: mime,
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
    const logoObjectKey = input.logoObjectKey ?? undefined;
    if (logoObjectKey) await this.assertKaryaImage(logoObjectKey, 'PARTNER_LOGO', actor.profileId);
    const operation = 'karya_partner_apply';
    const requestHash = karyaRequestHash(operation, {
      displayName,
      description,
      demoOnly,
      ...(logoObjectKey ? { logoObjectKey } : {}),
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
            ...(logoObjectKey ? { logoObjectKey } : {}),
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

  async getPartnerSummary(ownerId: string): Promise<PartnerDashboardSummaryDto> {
    return this.withDatabase(() =>
      this.database.getClient().$transaction(
        async (tx) => {
          const partner = await tx.partner.findUnique({
            where: { ownerId },
            select: { id: true },
          });
          if (!partner) throw new NotFoundException();

          const partnerId = partner.id;
          const [totalJobs, openJobs, inProgressAssignments, incomingAssignments] =
            await Promise.all([
              tx.job.count({ where: { partnerId } }),
              tx.job.count({ where: { partnerId, status: 'OPEN' } }),
              tx.jobAssignment.count({
                where: {
                  job: { partnerId },
                  status: { in: ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'] },
                },
              }),
              tx.jobAssignment.count({
                where: {
                  job: { partnerId },
                  status: { in: ['SUBMITTED', 'UNDER_REVIEW'] },
                },
              }),
            ]);

          return { totalJobs, openJobs, inProgressAssignments, incomingAssignments };
        },
        { isolationLevel: 'RepeatableRead' },
      ),
    );
  }

  async listPartnerJobs(
    ownerId: string,
    query: PartnerJobsQueryDto,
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

    const coverObjectKey = input.coverObjectKey ?? undefined;
    if (coverObjectKey) await this.assertKaryaImage(coverObjectKey, 'JOB_COVER', actor.profileId);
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
      ...(coverObjectKey ? { coverObjectKey } : {}),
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
            ...(coverObjectKey ? { coverObjectKey } : {}),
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
    if (input.coverObjectKey) {
      await this.assertKaryaImage(input.coverObjectKey, 'JOB_COVER', actor.profileId);
      patch.coverObjectKey = input.coverObjectKey;
    }
    if (input.title !== undefined) {
      patch.title = sanitizeKaryaText(input.title, 5, 160);
    }
    if (input.description !== undefined) {
      if (typeof input.description !== 'string') throw new UnprocessableEntityException();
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
        const extendsExpiredReview = locked.status === 'REVIEW'
          && locked.deadline_at <= now
          && patch.deadlineAt !== undefined
          && Object.keys(patch).length === 2
          && input.skillRequirements === undefined;
        const returnsToDraft = locked.status === 'OPEN' || extendsExpiredReview;
        if ((!returnsToDraft && locked.status !== 'DRAFT') || locked.revision !== input.revision) {
          throw new ConflictException();
        }

        if (returnsToDraft) {
          patch.status = 'DRAFT';
          patch.fundingStatus = 'UNFUNDED';
          patch.reviewReasonCode = null;
          patch.reviewNote = null;
        }
        if (input.quota !== undefined && input.quota < locked.claimed_count) {
          throw new UnprocessableEntityException();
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
        if (returnsToDraft) {
          await tx.auditLog.create({
            data: {
              actorId: actor.profileId,
              action: 'KARYA_JOB_RETURNED_TO_DRAFT',
              entityType: 'job',
              entityId: jobId,
              requestId: actor.requestId,
              metadata: { oldStatus: locked.status, newStatus: 'DRAFT', revision: updated.revision },
              occurredAt: now,
            },
          });
        }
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
      ...(input.revision !== undefined ? { revision: input.revision } : {}),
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
          if ((locked.cover_object_key || locked.reviewed_at || input.revision !== undefined) && input.revision !== locked.revision) {
            throw new ConflictException();
          }
          if (locked.partner_status !== 'VERIFIED') {
            throw new UnprocessableEntityException();
          }
          if (locked.deadline_at.getTime() <= now.getTime()) {
            throw new UnprocessableEntityException();
          }
          if (locked.cover_object_key) {
            await this.assertKaryaImage(locked.cover_object_key, "JOB_COVER", locked.partner_owner_id);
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
              fundingStatus: true,
              partner: { select: { ownerId: true, status: true } },
            },
          });
          if (!job) throw new NotFoundException();
          if (job.partner.ownerId === actor.profileId) {
            throw new ForbiddenException();
          }
          if (
            job.status === 'DRAFT' ||
            job.status === 'REVIEW' ||
            job.fundingStatus === 'UNFUNDED' ||
            job.partner.status !== 'VERIFIED'
          ) {
            throw new NotFoundException();
          }
          throw new SlotUnavailableException();
        }

        const checkinDays = await tx.dailyCheckin.count({ where: { userId: actor.profileId } });
        if (!mayClaimKaryaJob(checkinDays, claimed.reward_idr, claimed.demo_only)) {
          throw new KaryaLevelRequiredException();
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
          ...(query.stage ? { AND: [{ status: { in: assignmentStageStatuses[query.stage] } }] } : {}),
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

  async createSubmission(
    assignmentId: string,
    input: CreateSubmissionDto,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaAssignmentItemDto> {
    const textBody =
      input.textBody !== undefined && input.textBody.trim().length > 0
        ? sanitizePlainText(input.textBody, 1, 10000)
        : null;
    const files = validateSubmissionFiles(assignmentId, input.files ?? []);
    const operation = 'karya_submission_create';
    const requestHash = karyaRequestHash(operation, {
      assignmentId,
      textBody,
      files: files.map((f) => ({
        objectKey: f.objectKey,
        mime: f.mime,
        sizeBytes: f.sizeBytes.toString(),
      })),
    });

    return this.withDatabase(async () => {
      const client = this.database.getClient();
      if (files.length > 0) {
        const preNow = new Date();
        const existingIdem = await client.idempotencyKey.findUnique({
          where: {
            userId_operation_key: { userId: actor.profileId, operation, key },
          },
        });
        const isValidReplay =
          existingIdem &&
          existingIdem.expiresAt.getTime() > preNow.getTime() &&
          existingIdem.requestHash === requestHash;

        if (!isValidReplay) {
          if (
            existingIdem &&
            existingIdem.expiresAt.getTime() > preNow.getTime()
          ) {
            throw new ConflictException();
          }
          const pre = await client.jobAssignment.findUnique({
            where: { id: assignmentId },
            select: {
              workerId: true,
              status: true,
              deadlineSnapshot: true,
              deliverableTypeSnapshot: true,
            },
          });
          if (!pre || pre.workerId !== actor.profileId) {
            throw new NotFoundException();
          }
          if (
            pre.status !== 'ASSIGNED' &&
            pre.status !== 'IN_PROGRESS' &&
            pre.status !== 'REVISION_REQUESTED'
          ) {
            throw new ConflictException();
          }
          if (pre.deadlineSnapshot.getTime() <= preNow.getTime()) {
            throw new UnprocessableEntityException();
          }
          assertDeliverableRequirements(
            pre.deliverableTypeSnapshot,
            textBody,
            files,
          );
          const allowedMimes = submissionAllowedMimes(
            pre.deliverableTypeSnapshot,
          );
          const verifiedFiles = await Promise.all(
            files.map((file) =>
              this.storage.assertObjectValid(file.objectKey, {
                maxBytes: MAX_SUBMISSION_FILE_BYTES,
                allowedMimes,
                expectedMime: file.mime,
              }),
            ),
          );
          for (let i = 0; i < files.length; i += 1) {
            const verified = verifiedFiles[i];
            const target = files[i];
            if (verified && target) {
              target.sizeBytes = BigInt(verified.sizeBytes);
              target.mime = verified.mime;
            }
          }
        }
      }

      return client.$transaction(async (tx) => {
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
            where: { id: assignmentId },
            include: assignmentDetailInclude,
          });
          if (!existing) throw new ConflictException();
          return toAssignmentDto(existing, true);
        }

        const locked = await this.lockAssignmentFull(tx, assignmentId);
        if (!locked || locked.worker_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (
          locked.status !== 'ASSIGNED' &&
          locked.status !== 'IN_PROGRESS' &&
          locked.status !== 'REVISION_REQUESTED'
        ) {
          throw new ConflictException();
        }
        if (locked.deadline_snapshot.getTime() <= now.getTime()) {
          throw new UnprocessableEntityException();
        }

        assertDeliverableRequirements(
          locked.deliverable_type_snapshot,
          textBody,
          files,
        );

        const latest = await tx.jobSubmission.findFirst({
          where: { assignmentId },
          orderBy: [{ version: 'desc' }],
          select: { version: true },
        });
        const nextVersion = (latest?.version ?? 0) + 1;
        const submissionId = randomUUID();

        await tx.jobSubmission.create({
          data: {
            id: submissionId,
            assignmentId,
            version: nextVersion,
            textBody,
            ...(files.length > 0
              ? {
                  files: {
                    create: files.map((f) => ({
                      id: randomUUID(),
                      objectKey: f.objectKey,
                      mime: f.mime,
                      sizeBytes: f.sizeBytes,
                    })),
                  },
                }
              : {}),
          },
        });

        await tx.jobStatusEvent.create({
          data: {
            id: randomUUID(),
            assignmentId,
            actorId: actor.profileId,
            fromStatus: locked.status,
            toStatus: 'SUBMITTED',
            reasonCode:
              nextVersion === 1 ? 'SUBMISSION_CREATED' : 'REVISION_SUBMITTED',
          },
        });

        const updated = await tx.jobAssignment.update({
          where: { id: assignmentId },
          data: {
            status: 'SUBMITTED',
            ...(!locked.started_at ? { startedAt: now } : {}),
          },
          include: assignmentDetailInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: submissionId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_SUBMISSION_CREATED',
            entityType: 'job_submission',
            entityId: submissionId,
            requestId: actor.requestId,
            metadata: {
              assignmentId,
              jobId: locked.job_id,
              version: nextVersion,
              fileCount: files.length,
              oldStatus: locked.status,
              newStatus: 'SUBMITTED',
            },
            occurredAt: now,
          },
        });

        return toAssignmentDto(updated, true);
      });
    });
  }

  async reviewSubmission(
    submissionId: string,
    input: ReviewSubmissionDto,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaAssignmentItemDto> {
    const rawReason = input.reason?.trim() ?? '';
    let sanitizedReason: string | null = null;
    if (input.decision === 'REVISE' || input.decision === 'REJECT') {
      if (rawReason.length < 5) {
        throw new UnprocessableEntityException();
      }
      sanitizedReason = sanitizePlainText(rawReason, 5, 1000);
    } else if (rawReason.length > 0) {
      sanitizedReason = sanitizePlainText(rawReason, 1, 1000);
    }

    const operation = 'karya_submission_review';
    const requestHash = karyaRequestHash(operation, {
      submissionId,
      decision: input.decision,
      reason: sanitizedReason,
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
          const existing = await tx.jobAssignment.findUnique({
            where: { id: replay.resourceId },
            include: assignmentDetailInclude,
          });
          if (!existing) throw new ConflictException();
          return toAssignmentDto(existing, true);
        }

        const submission = await tx.jobSubmission.findUnique({
          where: { id: submissionId },
          select: { id: true, assignmentId: true, version: true },
        });
        if (!submission) throw new NotFoundException();

        const locked = await this.lockAssignmentFull(tx, submission.assignmentId);
        if (!locked || locked.partner_owner_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.worker_id === actor.profileId) {
          throw new ForbiddenException();
        }
        if (locked.status !== 'SUBMITTED' && locked.status !== 'UNDER_REVIEW') {
          throw new ConflictException();
        }

        const latest = await tx.jobSubmission.findFirst({
          where: { assignmentId: locked.id },
          orderBy: [{ version: 'desc' }],
          include: { review: { select: { id: true } } },
        });
        if (!latest || latest.id !== submissionId || latest.review) {
          throw new ConflictException();
        }

        const reviewId = randomUUID();
        let nextStatus: JobAssignmentStatus;

        if (input.decision === 'REVISE') {
          if (
            locked.revisions_used >= locked.revision_limit_snapshot ||
            locked.deadline_snapshot.getTime() <= now.getTime()
          ) {
            throw new UnprocessableEntityException();
          }
          nextStatus = 'REVISION_REQUESTED';

          await tx.jobReview.create({
            data: {
              id: reviewId,
              submissionId,
              reviewerId: actor.profileId,
              decision: 'REVISE',
              reason: sanitizedReason,
            },
          });

          await tx.jobStatusEvent.create({
            data: {
              id: randomUUID(),
              assignmentId: locked.id,
              actorId: actor.profileId,
              fromStatus: locked.status,
              toStatus: 'REVISION_REQUESTED',
              reasonCode: 'PARTNER_REQUESTED_REVISION',
            },
          });

          await tx.jobAssignment.update({
            where: { id: locked.id },
            data: {
              status: 'REVISION_REQUESTED',
              revisionsUsed: { increment: 1 },
            },
          });
        } else if (input.decision === 'REJECT') {
          nextStatus = 'CANCELLED';

          await tx.jobReview.create({
            data: {
              id: reviewId,
              submissionId,
              reviewerId: actor.profileId,
              decision: 'REJECT',
              reason: sanitizedReason,
            },
          });

          await tx.jobStatusEvent.create({
            data: {
              id: randomUUID(),
              assignmentId: locked.id,
              actorId: actor.profileId,
              fromStatus: locked.status,
              toStatus: 'CANCELLED',
              reasonCode: 'PARTNER_REJECTED_SUBMISSION',
            },
          });

          await tx.jobAssignment.update({
            where: { id: locked.id },
            data: { status: 'CANCELLED' },
          });
        } else {
          nextStatus = 'AWAITING_PAYMENT';

          await tx.jobReview.create({
            data: {
              id: reviewId,
              submissionId,
              reviewerId: actor.profileId,
              decision: 'APPROVE',
              reason: sanitizedReason,
            },
          });

          await tx.jobStatusEvent.createMany({
            data: [
              {
                id: randomUUID(),
                assignmentId: locked.id,
                actorId: actor.profileId,
                fromStatus: locked.status,
                toStatus: 'APPROVED',
                reasonCode: 'PARTNER_APPROVED_SUBMISSION',
              },
              {
                id: randomUUID(),
                assignmentId: locked.id,
                actorId: actor.profileId,
                fromStatus: 'APPROVED',
                toStatus: 'AWAITING_PAYMENT',
                reasonCode: 'PAYMENT_RECORD_CREATED',
              },
            ],
          });

          await tx.jobPayment.upsert({
            where: { assignmentId: locked.id },
            create: {
              id: randomUUID(),
              assignmentId: locked.id,
              amountIdr: locked.reward_snapshot,
              status: 'AWAITING',
              payerId: locked.partner_owner_id,
              receiverId: locked.worker_id,
            },
            update: {
              status: 'AWAITING',
            },
          });

          await tx.jobAssignment.update({
            where: { id: locked.id },
            data: { status: 'AWAITING_PAYMENT' },
          });
        }

        const refreshed = await tx.jobAssignment.findUnique({
          where: { id: locked.id },
          include: assignmentDetailInclude,
        });
        if (!refreshed) throw new ConflictException();

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: locked.id,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: `KARYA_SUBMISSION_${input.decision}`,
            entityType: 'job_review',
            entityId: reviewId,
            requestId: actor.requestId,
            metadata: {
              assignmentId: locked.id,
              submissionId,
              version: submission.version,
              decision: input.decision,
              oldStatus: locked.status,
              newStatus: nextStatus,
            },
            occurredAt: now,
          },
        });

        await emitNeutralNotification(tx, {
          recipientId: locked.worker_id,
          type: 'KARYA_SUBMISSION_REVIEWED',
          entityId: locked.id,
          now,
        });

        return toAssignmentDto(refreshed, true);
      }),
    );
  }

  async openDispute(
    assignmentId: string,
    input: OpenDisputeDto,
    actor: KaryaActor,
    key: string,
  ): Promise<JobDisputeItemDto> {
    const reason = sanitizePlainText(input.reason, 10, 2000);
    const operation = 'karya_dispute_open';
    const requestHash = karyaRequestHash(operation, {
      assignmentId,
      reason,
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
          const existing = await tx.jobDispute.findUnique({
            where: { id: replay.resourceId },
            include: disputeBaseInclude,
          });
          if (!existing) throw new ConflictException();
          return toDisputeDto(existing);
        }

        const locked = await this.lockAssignmentFull(tx, assignmentId);
        if (!locked) throw new NotFoundException();
        const isParticipant =
          locked.worker_id === actor.profileId ||
          locked.partner_owner_id === actor.profileId;
        if (!isParticipant) {
          throw new NotFoundException();
        }
        if (!disputableStatuses.has(locked.status)) {
          throw new ConflictException();
        }

        const existingOpen = await tx.jobDispute.findFirst({
          where: { assignmentId, status: 'OPEN' },
          select: { id: true },
        });
        if (existingOpen) {
          throw new ConflictException();
        }

        const disputeId = randomUUID();
        const created = await tx.jobDispute.create({
          data: {
            id: disputeId,
            assignmentId,
            openedBy: actor.profileId,
            previousStatus: locked.status,
            reason,
            status: 'OPEN',
          },
          include: disputeBaseInclude,
        });

        await tx.jobAssignment.update({
          where: { id: assignmentId },
          data: { status: 'DISPUTED' },
        });

        await tx.jobPayment.updateMany({
          where: { assignmentId },
          data: { status: 'DISPUTED' },
        });

        await tx.jobStatusEvent.create({
          data: {
            id: randomUUID(),
            assignmentId,
            actorId: actor.profileId,
            fromStatus: locked.status,
            toStatus: 'DISPUTED',
            reasonCode: 'DISPUTE_OPENED',
          },
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: disputeId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_DISPUTE_OPENED',
            entityType: 'job_dispute',
            entityId: disputeId,
            requestId: actor.requestId,
            metadata: {
              assignmentId,
              jobId: locked.job_id,
              previousStatus: locked.status,
              newStatus: 'DISPUTED',
            },
            occurredAt: now,
          },
        });

        return toDisputeDto(created);
      }),
    );
  }

  async listAdminDisputes(
    query: AdminDisputesQueryDto,
  ): Promise<AdminDisputeListEnvelopeDto> {
    const cursor = query.cursor ? decodeKaryaCursor(query.cursor) : null;
    const status = query.status ?? 'OPEN';
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().jobDispute.findMany({
        where: {
          status,
          ...(cursor
            ? {
                OR: [
                  { createdAt: { gt: cursor.ts } },
                  { createdAt: cursor.ts, id: { gt: cursor.id } },
                ],
              }
            : {}),
        },
        include: adminDisputeInclude,
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: query.limit + 1,
      });

      const hasMore = rows.length > query.limit;
      const page = hasMore ? rows.slice(0, query.limit) : rows;
      const last = page[page.length - 1];
      return {
        data: page.map(toAdminDisputeDto),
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

  async resolveDispute(
    disputeId: string,
    input: ResolveDisputeDto,
    actor: KaryaActor,
    key: string,
  ): Promise<AdminDisputeItemDto> {
    const resolution = sanitizePlainText(input.resolution, 10, 2000);
    const operation = 'karya_admin_dispute_resolve';
    const requestHash = karyaRequestHash(operation, {
      disputeId,
      targetStatus: input.targetStatus,
      resolution,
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
          const existing = await tx.jobDispute.findUnique({
            where: { id: replay.resourceId },
            include: adminDisputeInclude,
          });
          if (!existing) throw new ConflictException();
          return toAdminDisputeDto(existing);
        }

        const rows = await tx.$queryRaw<LockedDisputeRow[]>`
          SELECT
            d.id,
            d.assignment_id,
            d.opened_by,
            d.previous_status,
            d.status,
            a.status AS assignment_status,
            a.worker_id,
            p.owner_id AS partner_owner_id,
            a.reward_snapshot
          FROM pulih_private.job_disputes d
          INNER JOIN pulih_private.job_assignments a ON a.id = d.assignment_id
          INNER JOIN pulih_private.jobs j ON j.id = a.job_id
          INNER JOIN pulih_private.partners p ON p.id = j.partner_id
          WHERE d.id = ${disputeId}::uuid
          FOR UPDATE OF d, a
        `;
        const locked = rows[0];
        if (!locked) throw new NotFoundException();
        if (
          locked.worker_id === actor.profileId ||
          locked.partner_owner_id === actor.profileId
        ) {
          throw new ForbiddenException();
        }
        if (locked.status !== 'OPEN' || locked.assignment_status !== 'DISPUTED') {
          throw new ConflictException();
        }

        const nextStatus: JobAssignmentStatus =
          input.targetStatus === 'PREVIOUS'
            ? locked.previous_status
            : input.targetStatus;

        if (nextStatus === 'AWAITING_PAYMENT') {
          await tx.jobPayment.upsert({
            where: { assignmentId: locked.assignment_id },
            create: {
              id: randomUUID(),
              assignmentId: locked.assignment_id,
              amountIdr: locked.reward_snapshot,
              status: 'AWAITING',
              payerId: locked.partner_owner_id,
              receiverId: locked.worker_id,
            },
            update: { status: 'AWAITING' },
          });
        } else if (nextStatus === 'PROOF_SUBMITTED') {
          await tx.jobPayment.updateMany({
            where: { assignmentId: locked.assignment_id },
            data: { status: 'PROOF_SUBMITTED' },
          });
        }

        await tx.jobAssignment.update({
          where: { id: locked.assignment_id },
          data: { status: nextStatus },
        });

        await tx.jobStatusEvent.create({
          data: {
            id: randomUUID(),
            assignmentId: locked.assignment_id,
            actorId: actor.profileId,
            fromStatus: 'DISPUTED',
            toStatus: nextStatus,
            reasonCode: 'DISPUTE_RESOLVED',
          },
        });

        const updated = await tx.jobDispute.update({
          where: { id: disputeId },
          data: {
            status: 'RESOLVED',
            resolution,
            resolvedBy: actor.profileId,
            resolvedAt: now,
          },
          include: adminDisputeInclude,
        });

        await tx.idempotencyKey.create({
          data: {
            userId: actor.profileId,
            key,
            operation,
            requestHash,
            resourceId: disputeId,
            resultStatus: 201,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });

        await tx.auditLog.create({
          data: {
            actorId: actor.profileId,
            action: 'KARYA_DISPUTE_RESOLVED',
            entityType: 'job_dispute',
            entityId: disputeId,
            requestId: actor.requestId,
            metadata: {
              assignmentId: locked.assignment_id,
              targetStatus: input.targetStatus,
              oldStatus: 'DISPUTED',
              newStatus: nextStatus,
            },
            occurredAt: now,
          },
        });

        return toAdminDisputeDto(updated);
      }),
    );
  }

  async signUpload(
    input: SignUploadDto,
    actor: KaryaActor,
  ): Promise<SignedUploadDto> {
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const now = new Date();
      const recentSignCount = await client.auditLog.count({
        where: {
          actorId: actor.profileId,
          action: 'KARYA_UPLOAD_SIGNED',
          occurredAt: {
            gte: new Date(now.getTime() - UPLOAD_SIGN_RATE_LIMIT_WINDOW_MS),
          },
        },
      });
      if (recentSignCount >= UPLOAD_SIGN_RATE_LIMIT_MAX) {
        throw new TooManyRequestsException();
      }
      const assignment = await client.jobAssignment.findUnique({
        where: { id: input.assignmentId },
        include: {
          job: {
            select: {
              partner: { select: { ownerId: true } },
            },
          },
          payment: { select: { status: true } },
        },
      });
      if (!assignment) throw new NotFoundException();

      if (input.purpose === 'KARYA_SUBMISSION') {
        if (assignment.workerId !== actor.profileId) {
          throw new NotFoundException();
        }
        if (
          assignment.status !== 'ASSIGNED' &&
          assignment.status !== 'IN_PROGRESS' &&
          assignment.status !== 'REVISION_REQUESTED'
        ) {
          throw new ConflictException();
        }
        if (
          assignment.deliverableTypeSnapshot === 'TEXT' ||
          assignment.deadlineSnapshot.getTime() <= now.getTime()
        ) {
          throw new UnprocessableEntityException();
        }
      } else {
        if (assignment.job.partner.ownerId !== actor.profileId) {
          throw new NotFoundException();
        }
        if (assignment.workerId === actor.profileId) {
          throw new ForbiddenException();
        }
        if (
          assignment.status !== 'AWAITING_PAYMENT' ||
          assignment.payment?.status !== 'AWAITING'
        ) {
          throw new ConflictException();
        }
      }

      const { mime, maxBytes } = validateUploadRequest(
        input.purpose,
        input.mime,
        input.sizeBytes,
        assignment.deliverableTypeSnapshot,
      );
      const safeName = sanitizeUploadFileName(input.fileName, mime);
      const objectKey = buildPrivateObjectKey(
        input.purpose,
        input.assignmentId,
        safeName,
        randomUUID(),
      );
      const ticket = await this.storage.createSignedUploadUrl(objectKey);

      await client.auditLog.create({
        data: {
          actorId: actor.profileId,
          action: 'KARYA_UPLOAD_SIGNED',
          entityType: 'job_assignment',
          entityId: input.assignmentId,
          requestId: actor.requestId,
          metadata: {
            purpose: input.purpose,
            mime,
            sizeBytes: input.sizeBytes,
          },
          occurredAt: now,
        },
      });

      return {
        ...ticket,
        maxBytes,
      };
    });
  }

  async signDownload(
    input: SignDownloadDto,
    actor: KaryaActor,
  ): Promise<SignedDownloadDto> {
    const objectKey = input.objectKey.trim();
    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const now = new Date();
      const assignment = await client.jobAssignment.findUnique({
        where: { id: input.assignmentId },
        include: {
          job: {
            select: {
              partner: { select: { ownerId: true } },
            },
          },
          payment: { select: { proofObjectKey: true } },
        },
      });
      if (!assignment) throw new NotFoundException();

      const isParticipant =
        assignment.workerId === actor.profileId ||
        assignment.job.partner.ownerId === actor.profileId;
      let isDisputeAdmin = false;
      if (!isParticipant && actor.roles.includes('ADMIN')) {
        const dispute = await client.jobDispute.findFirst({
          where: { assignmentId: input.assignmentId, status: 'OPEN' },
          select: { id: true },
        });
        isDisputeAdmin = Boolean(dispute);
      }
      if (!isParticipant && !isDisputeAdmin) {
        throw new NotFoundException();
      }

      const matchesPaymentProof = assignment.payment?.proofObjectKey === objectKey;
      let matchesSubmissionFile = false;
      if (!matchesPaymentProof) {
        const fileRecord = await client.jobSubmissionFile.findFirst({
          where: {
            objectKey,
            submission: { assignmentId: input.assignmentId },
          },
          select: { id: true },
        });
        matchesSubmissionFile = Boolean(fileRecord);
      }
      if (!matchesPaymentProof && !matchesSubmissionFile) {
        throw new NotFoundException();
      }

      const ticket = await this.storage.createSignedDownloadUrl(
        objectKey,
        MAX_SIGNED_DOWNLOAD_TTL_SECONDS,
      );

      await client.auditLog.create({
        data: {
          actorId: actor.profileId,
          action: 'KARYA_DOWNLOAD_SIGNED',
          entityType: 'job_assignment',
          entityId: input.assignmentId,
          requestId: actor.requestId,
          metadata: {
            kind: matchesPaymentProof ? 'PAYMENT_PROOF' : 'SUBMISSION_FILE',
            ttlSeconds: ticket.expiresInSeconds,
          },
          occurredAt: now,
        },
      });

      return ticket;
    });
  }

  async submitPaymentProof(
    assignmentId: string,
    input: SubmitPaymentProofDto,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaAssignmentItemDto> {
    const proofObjectKey = validatePaymentProofObjectKey(
      assignmentId,
      input.proofObjectKey,
    );
    const amountIdr = parseRewardIdr(input.amountIdr);
    const operation = 'karya_payment_proof_submit';
    const requestHash = karyaRequestHash(operation, {
      assignmentId,
      proofObjectKey,
      amountIdr: amountIdr.toString(),
    });

    return this.withDatabase(async () => {
      const client = this.database.getClient();
      const preNow = new Date();
      const existingIdem = await client.idempotencyKey.findUnique({
        where: {
          userId_operation_key: { userId: actor.profileId, operation, key },
        },
      });
      const isValidReplay =
        existingIdem &&
        existingIdem.expiresAt.getTime() > preNow.getTime() &&
        existingIdem.requestHash === requestHash;

      if (!isValidReplay) {
        if (
          existingIdem &&
          existingIdem.expiresAt.getTime() > preNow.getTime()
        ) {
          throw new ConflictException();
        }
        const pre = await client.jobAssignment.findUnique({
          where: { id: assignmentId },
          include: {
            job: { select: { partner: { select: { ownerId: true } } } },
            payment: { select: { id: true, status: true, amountIdr: true } },
          },
        });
        if (!pre || pre.job.partner.ownerId !== actor.profileId) {
          throw new NotFoundException();
        }
        if (pre.workerId === actor.profileId) {
          throw new ForbiddenException();
        }
        if (
          pre.status !== 'AWAITING_PAYMENT' ||
          !pre.payment ||
          pre.payment.status !== 'AWAITING'
        ) {
          throw new ConflictException();
        }
        if (
          amountIdr !== pre.payment.amountIdr ||
          amountIdr !== pre.rewardSnapshot
        ) {
          throw new UnprocessableEntityException();
        }
        await this.storage.assertObjectValid(proofObjectKey, {
          maxBytes: MAX_PAYMENT_PROOF_BYTES,
          allowedMimes: ALLOWED_PAYMENT_PROOF_MIMES,
        });
      }

      return client.$transaction(async (tx) => {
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

        const locked = await this.lockAssignmentWithPayment(tx, assignmentId);
        if (!locked || locked.partner_owner_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (locked.worker_id === actor.profileId) {
          throw new ForbiddenException();
        }
        if (
          locked.status !== 'AWAITING_PAYMENT' ||
          !locked.payment_id ||
          locked.payment_status !== 'AWAITING'
        ) {
          throw new ConflictException();
        }
        if (
          locked.payment_amount_idr === null ||
          amountIdr !== locked.payment_amount_idr ||
          amountIdr !== locked.reward_snapshot
        ) {
          throw new UnprocessableEntityException();
        }

        await tx.jobPayment.update({
          where: { id: locked.payment_id },
          data: {
            status: 'PROOF_SUBMITTED',
            proofObjectKey,
            paidClaimedAt: now,
            payerId: actor.profileId,
          },
        });

        await tx.jobStatusEvent.create({
          data: {
            id: randomUUID(),
            assignmentId,
            actorId: actor.profileId,
            fromStatus: 'AWAITING_PAYMENT',
            toStatus: 'PROOF_SUBMITTED',
            reasonCode: 'PARTNER_SUBMITTED_PAYMENT_PROOF',
          },
        });

        const updated = await tx.jobAssignment.update({
          where: { id: assignmentId },
          data: { status: 'PROOF_SUBMITTED' },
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
            action: 'KARYA_PAYMENT_PROOF_SUBMITTED',
            entityType: 'job_payment',
            entityId: locked.payment_id,
            requestId: actor.requestId,
            metadata: {
              assignmentId,
              jobId: locked.job_id,
              amountIdr: amountIdr.toString(),
              oldStatus: 'AWAITING_PAYMENT',
              newStatus: 'PROOF_SUBMITTED',
            },
            occurredAt: now,
          },
        });

        await emitNeutralNotification(tx, {
          recipientId: locked.worker_id,
          type: 'KARYA_PAYMENT_CLAIMED',
          entityId: assignmentId,
          now,
        });

        return toAssignmentDto(updated, true);
      });
    });
  }

  async confirmPayment(
    assignmentId: string,
    actor: KaryaActor,
    key: string,
  ): Promise<KaryaAssignmentItemDto> {
    const operation = 'karya_payment_confirm';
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

        const locked = await this.lockAssignmentWithPayment(tx, assignmentId);
        if (!locked || locked.worker_id !== actor.profileId) {
          throw new NotFoundException();
        }
        if (
          locked.status !== 'PROOF_SUBMITTED' ||
          !locked.payment_id ||
          locked.payment_status !== 'PROOF_SUBMITTED'
        ) {
          throw new ConflictException();
        }

        await tx.jobPayment.update({
          where: { id: locked.payment_id },
          data: {
            status: 'CONFIRMED',
            confirmedAt: now,
          },
        });

        await tx.jobStatusEvent.create({
          data: {
            id: randomUUID(),
            assignmentId,
            actorId: actor.profileId,
            fromStatus: 'PROOF_SUBMITTED',
            toStatus: 'PAID',
            reasonCode: 'WORKER_CONFIRMED_PAYMENT',
          },
        });

        const updated = await tx.jobAssignment.update({
          where: { id: assignmentId },
          data: { status: 'PAID' },
          include: assignmentDetailInclude,
        });

        await this.promoteSkillsFromPaidJob(
          tx,
          locked.job_id,
          actor.profileId,
          now,
        );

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
            action: 'KARYA_PAYMENT_CONFIRMED',
            entityType: 'job_payment',
            entityId: locked.payment_id,
            requestId: actor.requestId,
            metadata: {
              assignmentId,
              jobId: locked.job_id,
              amountIdr: locked.reward_snapshot.toString(),
              oldStatus: 'PROOF_SUBMITTED',
              newStatus: 'PAID',
            },
            occurredAt: now,
          },
        });

        await emitNeutralNotification(tx, {
          recipientId: locked.partner_owner_id,
          type: 'KARYA_PAYMENT_CONFIRMED',
          entityId: assignmentId,
          now,
        });

        return toAssignmentDto(updated, true);
      }),
    );
  }

  private async lockAssignmentWithPayment(
    tx: Prisma.TransactionClient,
    assignmentId: string,
  ): Promise<LockedAssignmentPaymentRow | null> {
    const rows = await tx.$queryRaw<LockedAssignmentPaymentRow[]>`
      SELECT
        a.id,
        a.job_id,
        a.worker_id,
        j.partner_id,
        p.owner_id AS partner_owner_id,
        a.status,
        a.reward_snapshot,
        pay.id AS payment_id,
        pay.amount_idr AS payment_amount_idr,
        pay.status AS payment_status
      FROM pulih_private.job_assignments a
      INNER JOIN pulih_private.jobs j ON j.id = a.job_id
      INNER JOIN pulih_private.partners p ON p.id = j.partner_id
      LEFT JOIN pulih_private.job_payments pay ON pay.assignment_id = a.id
      WHERE a.id = ${assignmentId}::uuid
      FOR UPDATE OF a
    `;
    return rows[0] ?? null;
  }

  private async lockAssignmentFull(
    tx: Prisma.TransactionClient,
    assignmentId: string,
  ): Promise<LockedAssignmentFullRow | null> {
    const rows = await tx.$queryRaw<LockedAssignmentFullRow[]>`
      SELECT
        a.id,
        a.job_id,
        a.worker_id,
        j.partner_id,
        p.owner_id AS partner_owner_id,
        a.status,
        a.deliverable_type_snapshot,
        a.reward_snapshot,
        a.deadline_snapshot,
        a.revision_limit_snapshot,
        a.revisions_used,
        a.started_at
      FROM pulih_private.job_assignments a
      INNER JOIN pulih_private.jobs j ON j.id = a.job_id
      INNER JOIN pulih_private.partners p ON p.id = j.partner_id
      WHERE a.id = ${assignmentId}::uuid
      FOR UPDATE OF a
    `;
    return rows[0] ?? null;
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
        j.cover_object_key,
        j.partner_id,
        p.owner_id AS partner_owner_id,
        p.status AS partner_status,
        p.demo_only AS partner_demo_only,
        j.status,
        j.funding_status,
        j.demo_only,
        j.deadline_at,
        j.claimed_count,
        j.revision,
        j.reviewed_at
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
