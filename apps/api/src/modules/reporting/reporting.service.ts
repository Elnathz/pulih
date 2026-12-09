import { createHash, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type {
  GamblingReportChannel,
  GamblingReportStatus,
  Prisma,
} from '../../generated/prisma/client.js';
import { TooManyRequestsException } from '../../common/api-exception.filter.js';
import { PrismaService } from '../database/prisma.service.js';
import { extensionMatchesMime } from '../karya/karya-rules.js';
import { StorageService } from '../karya/storage.service.js';
import { emitNeutralNotification } from '../notifications/notifications-rules.js';
import {
  NON_REWARD_NOTICE,
  assertNoRawHtml,
  buildSafeSummary,
  canTransitionReportStatus,
  computeTargetHash,
  decryptReportField,
  defangTargetForDisplay,
  encryptReportField,
  generateGuestTrackingToken,
  hashGuestTrackingToken,
  normalizeReportTarget,
  parseObservedAt,
  resolveOfficialChannel,
  sanitizeEvidenceFileName,
  verifyGuestTrackingToken,
} from './reporting-rules.js';
import {
  REPORT_EVIDENCE_ALLOWED_MIMES,
  REPORT_EVIDENCE_MAX_BYTES,
  type CreateGamblingReportDto,
  type CreateGamblingReportResultDto,
  type GamblingReportDetailDto,
  type GamblingReportSummaryItemDto,
  type GamblingReportSummaryListEnvelopeDto,
  type ListReportsQueryDto,
  type ModerationGamblingReportItemDto,
  type ModerationGamblingReportListEnvelopeDto,
  type ModerationReportsQueryDto,
  type ReportEvidenceItemDto,
  type ReportSignedDownloadDto,
  type ReportSignedUploadDto,
  type ReportStatusHistoryItemDto,
  type SignReportEvidenceUploadDto,
  type TransitionGamblingReportDto,
} from './reporting.dto.js';

export interface ReportingActor {
  profileId: string;
  roles: string[];
  requestId: string;
}

export interface CreateReportContext {
  actor: ReportingActor | null;
  ip: string;
  requestId: string;
}

export interface GetReportContext {
  actor: ReportingActor | null;
  ip: string;
  guestToken?: string;
}

interface ReportRecordWithRelations {
  id: string;
  reporterId: string | null;
  guestTokenHash: string | null;
  trackingEnabled: boolean;
  guestIdempotencyKey: string | null;
  guestRequestHash: string | null;
  category:
    | 'SITE_URL'
    | 'SOCIAL_ACCOUNT'
    | 'PROMO_CONTENT'
    | 'BANK_OR_EWALLET_ACCOUNT';
  platform: string;
  targetCiphertext: string;
  targetHash: string;
  descriptionCiphertext: string | null;
  observedAt: Date;
  status: GamblingReportStatus;
  revision: number;
  forwardingChannel: GamblingReportChannel | null;
  officialReferenceCiphertext: string | null;
  createdAt: Date;
  updatedAt: Date;
  evidences: Array<{
    id: string;
    objectKey: string;
    mime: string;
    sizeBytes: number;
    uploadedAt: Date;
  }>;
  statusHistories: Array<{
    id: string;
    fromStatus: GamblingReportStatus | null;
    toStatus: GamblingReportStatus;
    reasonCode:
      | 'INCOMPLETE_DETAILS'
      | 'NOT_GAMBLING_RELATED'
      | 'DUPLICATE_MERGED'
      | 'READY_FOR_OFFICIAL_CHANNEL'
      | 'FORWARDED_WITH_REFERENCE'
      | 'EXTERNAL_STATUS_RECEIVED'
      | 'INVALID_OR_ABUSE'
      | 'OTHER';
    createdAt: Date;
  }>;
}

const REPORT_ALLOWED_MIME_SET = new Set<string>(REPORT_EVIDENCE_ALLOWED_MIMES);
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000;

const GUEST_CREATE_LIMIT = 5;
const USER_CREATE_LIMIT = 10;
const CREATE_WINDOW_MS = 60 * 60 * 1000;

const UPLOAD_SIGN_LIMIT = 20;
const UPLOAD_SIGN_WINDOW_MS = 10 * 60 * 1000;

const GUEST_FAIL_PER_REPORT_LIMIT = 10;
const GUEST_FAIL_PER_IP_LIMIT = 30;
const GUEST_FAIL_WINDOW_MS = 15 * 60 * 1000;

const MAX_BUCKET_ENTRIES = 5000;

interface RateBucket {
  timestamps: number[];
}

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeCursor(raw?: string): { createdAt: Date; id: string } | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(raw, 'base64url').toString('utf8'),
    ) as { createdAt?: unknown; id?: unknown };
    if (
      typeof parsed.createdAt !== 'string' ||
      typeof parsed.id !== 'string' ||
      !/^[0-9a-f-]{36}$/i.test(parsed.id)
    ) {
      throw new BadRequestException();
    }
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) {
      throw new BadRequestException();
    }
    return { createdAt, id: parsed.id };
  } catch {
    throw new BadRequestException();
  }
}

function isModeratorOrAdmin(roles: string[] | undefined): boolean {
  if (!roles) return false;
  return roles.includes('MODERATOR') || roles.includes('ADMIN');
}

@Injectable()
export class ReportingService {
  private readonly createBuckets = new Map<string, RateBucket>();
  private readonly uploadBuckets = new Map<string, RateBucket>();
  private readonly guestFailReportBuckets = new Map<string, RateBucket>();
  private readonly guestFailIpBuckets = new Map<string, RateBucket>();

  constructor(
    private readonly database: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private pruneBucket(
    map: Map<string, RateBucket>,
    key: string,
    windowMs: number,
    now: number,
  ): number[] {
    if (map.size > MAX_BUCKET_ENTRIES) {
      for (const [entryKey, entry] of map.entries()) {
        const fresh = entry.timestamps.filter((t) => now - t < windowMs);
        if (fresh.length === 0) map.delete(entryKey);
        else entry.timestamps = fresh;
      }
    }
    const existing = map.get(key);
    if (!existing) return [];
    const fresh = existing.timestamps.filter((t) => now - t < windowMs);
    if (fresh.length === 0) {
      map.delete(key);
      return [];
    }
    existing.timestamps = fresh;
    return fresh;
  }

  private assertWithinLimit(
    map: Map<string, RateBucket>,
    key: string,
    limit: number,
    windowMs: number,
    now: number = Date.now(),
  ): void {
    const fresh = this.pruneBucket(map, key, windowMs, now);
    if (fresh.length >= limit) {
      const oldest = fresh[0] ?? now;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((windowMs - (now - oldest)) / 1000),
      );
      throw new TooManyRequestsException(retryAfterSeconds);
    }
  }

  private recordAttempt(
    map: Map<string, RateBucket>,
    key: string,
    windowMs: number,
    now: number = Date.now(),
  ): void {
    const fresh = this.pruneBucket(map, key, windowMs, now);
    fresh.push(now);
    map.set(key, { timestamps: fresh });
  }

  private mapEvidences(
    rows: ReportRecordWithRelations['evidences'],
  ): ReportEvidenceItemDto[] {
    return rows.map((row) => ({
      id: row.id,
      mime: row.mime,
      sizeBytes: row.sizeBytes,
      uploadedAt: row.uploadedAt.toISOString(),
    }));
  }

  private mapHistories(
    rows: ReportRecordWithRelations['statusHistories'],
  ): ReportStatusHistoryItemDto[] {
    return rows.map((row) => ({
      id: row.id,
      fromStatus: row.fromStatus,
      toStatus: row.toStatus,
      reasonCode: row.reasonCode,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private mapDetail(record: ReportRecordWithRelations): GamblingReportDetailDto {
    const plainTarget = decryptReportField(
      'target',
      record.targetCiphertext,
      record.id,
    );
    const plainDescription = record.descriptionCiphertext
      ? decryptReportField('description', record.descriptionCiphertext, record.id)
      : null;
    const plainOfficialReference = record.officialReferenceCiphertext
      ? decryptReportField(
          'official-ref',
          record.officialReferenceCiphertext,
          record.id,
        )
      : null;
    const targetDisplay = defangTargetForDisplay(record.category, plainTarget);
    const observedAtIso = record.observedAt.toISOString();
    return {
      id: record.id,
      reporterType: record.reporterId ? 'USER' : 'GUEST',
      trackingEnabled: record.trackingEnabled,
      category: record.category,
      platform: record.platform,
      targetDisplay,
      description: plainDescription,
      observedAt: observedAtIso,
      status: record.status,
      revision: record.revision,
      forwardingChannel: record.forwardingChannel,
      officialReference: plainOfficialReference,
      safeSummary: buildSafeSummary({
        category: record.category,
        platform: record.platform,
        targetDisplay,
        observedAtIso,
        description: plainDescription,
      }),
      officialChannel: resolveOfficialChannel(record.category),
      nonRewardNotice: NON_REWARD_NOTICE,
      evidences: this.mapEvidences(record.evidences),
      statusHistories: this.mapHistories(record.statusHistories),
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  private mapSummary(
    record: ReportRecordWithRelations,
  ): GamblingReportSummaryItemDto {
    const plainTarget = decryptReportField(
      'target',
      record.targetCiphertext,
      record.id,
    );
    return {
      id: record.id,
      category: record.category,
      platform: record.platform,
      targetDisplay: defangTargetForDisplay(record.category, plainTarget),
      status: record.status,
      revision: record.revision,
      observedAt: record.observedAt.toISOString(),
      forwardingChannel: record.forwardingChannel,
      officialChannel: resolveOfficialChannel(record.category),
      evidenceCount: record.evidences.length,
      createdAt: record.createdAt.toISOString(),
      updatedAt: record.updatedAt.toISOString(),
    };
  }

  async signEvidenceUpload(
    input: SignReportEvidenceUploadDto,
    actor: ReportingActor,
  ): Promise<ReportSignedUploadDto> {
    if (!REPORT_ALLOWED_MIME_SET.has(input.mime)) {
      throw new UnprocessableEntityException();
    }
    const safeName = sanitizeEvidenceFileName(input.fileName);
    if (!extensionMatchesMime(safeName, input.mime)) {
      throw new UnprocessableEntityException();
    }
    const now = Date.now();
    this.assertWithinLimit(
      this.uploadBuckets,
      actor.profileId,
      UPLOAD_SIGN_LIMIT,
      UPLOAD_SIGN_WINDOW_MS,
      now,
    );
    this.recordAttempt(
      this.uploadBuckets,
      actor.profileId,
      UPLOAD_SIGN_WINDOW_MS,
      now,
    );
    const objectKey = `reports/uploads/${actor.profileId}/${randomUUID()}-${safeName}`;
    const ticket = await this.storage.createSignedUploadUrl(objectKey);
    return {
      ...ticket,
      maxBytes: REPORT_EVIDENCE_MAX_BYTES,
    };
  }

  async signEvidenceDownload(
    reportId: string,
    evidenceId: string,
    actor: ReportingActor,
  ): Promise<ReportSignedDownloadDto> {
    const prisma = this.database.getClient();
    const report = await prisma.gamblingReport.findUnique({
      where: { id: reportId },
      select: { id: true, reporterId: true },
    });
    if (!report) {
      throw new NotFoundException();
    }
    const allowed =
      report.reporterId === actor.profileId || isModeratorOrAdmin(actor.roles);
    if (!allowed) {
      throw new NotFoundException();
    }
    const evidence = await prisma.reportEvidence.findFirst({
      where: { id: evidenceId, reportId },
    });
    if (!evidence) {
      throw new NotFoundException();
    }
    return this.storage.createSignedDownloadUrl(evidence.objectKey, 300);
  }

  async createReport(
    input: CreateGamblingReportDto,
    ctx: CreateReportContext,
    idempotencyKey: string,
  ): Promise<CreateGamblingReportResultDto> {
    assertNoRawHtml(input.platform);
    assertNoRawHtml(input.target);
    if (input.description) {
      assertNoRawHtml(input.description);
    }
    const normalizedTarget = normalizeReportTarget(input.category, input.target);
    const observedAt = parseObservedAt(input.observedAt);
    const evidencesInput = input.evidences ?? [];

    if (!ctx.actor && evidencesInput.length > 0) {
      throw new UnprocessableEntityException();
    }

    const requestHash = sha256Hex(
      JSON.stringify({
        category: input.category,
        platform: input.platform.trim(),
        target: normalizedTarget,
        description: input.description?.trim() ?? null,
        observedAt: observedAt.toISOString(),
        enableTracking: ctx.actor ? true : (input.enableTracking ?? true),
        evidences: evidencesInput.map((e) => ({
          objectKey: e.objectKey,
          mime: e.mime,
          sizeBytes: e.sizeBytes,
        })),
      }),
    );

    const prisma = this.database.getClient();

    if (ctx.actor) {
      const existingKey = await prisma.idempotencyKey.findUnique({
        where: {
          userId_operation_key: {
            userId: ctx.actor.profileId,
            operation: 'reporting.create',
            key: idempotencyKey,
          },
        },
      });
      if (existingKey) {
        if (existingKey.requestHash !== requestHash) {
          throw new ConflictException();
        }
        const existingReport = (await prisma.gamblingReport.findUnique({
          where: { id: existingKey.resourceId },
          include: {
            evidences: { orderBy: { uploadedAt: 'asc' } },
            statusHistories: { orderBy: { createdAt: 'asc' } },
          },
        })) as ReportRecordWithRelations | null;
        if (!existingReport) throw new ConflictException();
        return Object.assign(this.mapDetail(existingReport), {
      guestTrackingToken: null,
    });
      }
    } else {
      const existingGuest = (await prisma.gamblingReport.findFirst({
        where: { guestIdempotencyKey: idempotencyKey },
        include: {
          evidences: { orderBy: { uploadedAt: 'asc' } },
          statusHistories: { orderBy: { createdAt: 'asc' } },
        },
      })) as ReportRecordWithRelations | null;
      if (existingGuest) {
        if (existingGuest.guestRequestHash !== requestHash) {
          throw new ConflictException();
        }
        return Object.assign(this.mapDetail(existingGuest), {
      guestTrackingToken: null,
    });
      }
    }

    const now = Date.now();
    const rateKey = ctx.actor ? `user:${ctx.actor.profileId}` : `guest:${ctx.ip}`;
    const rateLimit = ctx.actor ? USER_CREATE_LIMIT : GUEST_CREATE_LIMIT;
    this.assertWithinLimit(
      this.createBuckets,
      rateKey,
      rateLimit,
      CREATE_WINDOW_MS,
      now,
    );

    const verifiedEvidences: Array<{
      id: string;
      objectKey: string;
      mime: string;
      sizeBytes: number;
    }> = [];

    if (ctx.actor && evidencesInput.length > 0) {
      const expectedPrefix = `reports/uploads/${ctx.actor.profileId}/`;
      const seenKeys = new Set<string>();
      for (const item of evidencesInput) {
        if (
          !item.objectKey.startsWith(expectedPrefix) ||
          seenKeys.has(item.objectKey)
        ) {
          throw new UnprocessableEntityException();
        }
        seenKeys.add(item.objectKey);
        const verified = await this.storage.assertObjectValid(item.objectKey, {
          maxBytes: REPORT_EVIDENCE_MAX_BYTES,
          allowedMimes: REPORT_ALLOWED_MIME_SET,
          expectedMime: item.mime,
        });
        verifiedEvidences.push({
          id: randomUUID(),
          objectKey: item.objectKey,
          mime: verified.mime,
          sizeBytes: verified.sizeBytes,
        });
      }
    }

    const reportId = randomUUID();
    const targetHash = computeTargetHash(input.category, normalizedTarget);
    const targetCiphertext = encryptReportField(
      'target',
      input.target.trim(),
      reportId,
    );
    const descriptionCiphertext =
      input.description && input.description.trim().length > 0
        ? encryptReportField('description', input.description.trim(), reportId)
        : null;

    const trackingEnabled = ctx.actor ? true : (input.enableTracking ?? true);
    const rawGuestToken = ctx.actor ? null : generateGuestTrackingToken();
    const guestTokenHash = rawGuestToken
      ? hashGuestTrackingToken(rawGuestToken)
      : null;

    const created = await prisma.$transaction(async (tx) => {
      await tx.gamblingReport.create({
        data: {
          id: reportId,
          reporterId: ctx.actor?.profileId ?? null,
          guestTokenHash,
          trackingEnabled,
          guestIdempotencyKey: ctx.actor ? null : idempotencyKey,
          guestRequestHash: ctx.actor ? null : requestHash,
          category: input.category,
          platform: input.platform.trim(),
          targetCiphertext,
          targetHash,
          descriptionCiphertext,
          observedAt,
          status: 'SUBMITTED',
          revision: 1,
        },
      });

      if (verifiedEvidences.length > 0) {
        await tx.reportEvidence.createMany({
          data: verifiedEvidences.map((item) => ({
            id: item.id,
            reportId,
            objectKey: item.objectKey,
            mime: item.mime,
            sizeBytes: item.sizeBytes,
          })),
        });
      }

      await tx.reportStatusHistory.create({
        data: {
          id: randomUUID(),
          reportId,
          actorId: ctx.actor?.profileId ?? null,
          fromStatus: null,
          toStatus: 'SUBMITTED',
          reasonCode: 'OTHER',
        },
      });

      if (ctx.actor) {
        await tx.idempotencyKey.create({
          data: {
            userId: ctx.actor.profileId,
            operation: 'reporting.create',
            key: idempotencyKey,
            requestHash,
            resourceId: reportId,
            resultStatus: 201,
            expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
          },
        });
      }

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          actorId: ctx.actor?.profileId ?? null,
          action: 'report.created',
          entityType: 'gambling_report',
          entityId: reportId,
          requestId: ctx.requestId,
          occurredAt: new Date(),
          metadata: {
            category: input.category,
            reporterType: ctx.actor ? 'USER' : 'GUEST',
            trackingEnabled,
            evidenceCount: verifiedEvidences.length,
          },
        },
      });

      return (await tx.gamblingReport.findUnique({
        where: { id: reportId },
        include: {
          evidences: { orderBy: { uploadedAt: 'asc' } },
          statusHistories: { orderBy: { createdAt: 'asc' } },
        },
      })) as ReportRecordWithRelations;
    });

    this.recordAttempt(this.createBuckets, rateKey, CREATE_WINDOW_MS, now);

    return Object.assign(this.mapDetail(created), {
      guestTrackingToken:
        !ctx.actor && trackingEnabled ? rawGuestToken : null,
    });
  }

  async listMyReports(
    query: ListReportsQueryDto,
    actor: ReportingActor,
  ): Promise<GamblingReportSummaryListEnvelopeDto> {
    const cursor = decodeCursor(query.cursor);
    const prisma = this.database.getClient();
    const where: Prisma.GamblingReportWhereInput = {
      reporterId: actor.profileId,
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              {
                AND: [
                  { createdAt: cursor.createdAt },
                  { id: { lt: cursor.id } },
                ],
              },
            ],
          }
        : {}),
    };

    const rows = (await prisma.gamblingReport.findMany({
      where,
      include: {
        evidences: { orderBy: { uploadedAt: 'asc' } },
        statusHistories: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    })) as ReportRecordWithRelations[];

    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;
    const last = page[page.length - 1];

    return {
      data: page.map((row) => this.mapSummary(row)),
      ...(hasMore && last
        ? { meta: { nextCursor: encodeCursor(last.createdAt, last.id) } }
        : {}),
    };
  }

  async getReportDetail(
    reportId: string,
    ctx: GetReportContext,
  ): Promise<GamblingReportDetailDto> {
    const prisma = this.database.getClient();

    if (ctx.actor) {
      const report = (await prisma.gamblingReport.findUnique({
        where: { id: reportId },
        include: {
          evidences: { orderBy: { uploadedAt: 'asc' } },
          statusHistories: { orderBy: { createdAt: 'asc' } },
        },
      })) as ReportRecordWithRelations | null;
      if (!report) {
        throw new NotFoundException();
      }
      const allowed =
        report.reporterId === ctx.actor.profileId ||
        isModeratorOrAdmin(ctx.actor.roles);
      if (!allowed) {
        throw new NotFoundException();
      }
      return this.mapDetail(report);
    }

    const now = Date.now();
    const reportIpKey = `${ctx.ip}:${reportId}`;
    this.assertWithinLimit(
      this.guestFailReportBuckets,
      reportIpKey,
      GUEST_FAIL_PER_REPORT_LIMIT,
      GUEST_FAIL_WINDOW_MS,
      now,
    );
    this.assertWithinLimit(
      this.guestFailIpBuckets,
      ctx.ip,
      GUEST_FAIL_PER_IP_LIMIT,
      GUEST_FAIL_WINDOW_MS,
      now,
    );

    const failGuest = (): never => {
      this.recordAttempt(
        this.guestFailReportBuckets,
        reportIpKey,
        GUEST_FAIL_WINDOW_MS,
        now,
      );
      this.recordAttempt(
        this.guestFailIpBuckets,
        ctx.ip,
        GUEST_FAIL_WINDOW_MS,
        now,
      );
      throw new NotFoundException();
    };

    const token = ctx.guestToken?.trim() ?? '';
    if (token.length < 16) {
      failGuest();
    }

    const report = (await prisma.gamblingReport.findUnique({
      where: { id: reportId },
      include: {
        evidences: { orderBy: { uploadedAt: 'asc' } },
        statusHistories: { orderBy: { createdAt: 'asc' } },
      },
    })) as ReportRecordWithRelations | null;

    if (
      !report ||
      report.reporterId !== null ||
      !report.trackingEnabled ||
      !report.guestTokenHash ||
      !verifyGuestTrackingToken(token, report.guestTokenHash)
    ) {
      failGuest();
    }

    return this.mapDetail(report!);
  }

  async listModerationReports(
    query: ModerationReportsQueryDto,
    moderator: ReportingActor,
  ): Promise<ModerationGamblingReportListEnvelopeDto> {
    const cursor = decodeCursor(query.cursor);
    const prisma = this.database.getClient();
    const where: Prisma.GamblingReportWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              {
                AND: [
                  { createdAt: cursor.createdAt },
                  { id: { lt: cursor.id } },
                ],
              },
            ],
          }
        : {}),
    };

    const rows = (await prisma.gamblingReport.findMany({
      where,
      include: {
        evidences: { orderBy: { uploadedAt: 'asc' } },
        statusHistories: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
    })) as ReportRecordWithRelations[];

    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;
    const last = page[page.length - 1];

    const uniqueHashes = [...new Set(page.map((row) => row.targetHash))];
    const duplicateCounts = new Map<string, number>();
    if (uniqueHashes.length > 0) {
      const grouped = await prisma.gamblingReport.groupBy({
        by: ['targetHash'],
        where: { targetHash: { in: uniqueHashes } },
        _count: { _all: true },
      });
      for (const row of grouped) {
        duplicateCounts.set(row.targetHash, row._count._all);
      }
    }

    const data: ModerationGamblingReportItemDto[] = page.map((row) =>
      Object.assign(this.mapDetail(row), {
        duplicateCount: duplicateCounts.get(row.targetHash) ?? 1,
        isOwnReport: row.reporterId === moderator.profileId,
      }),
    );

    return {
      data,
      ...(hasMore && last
        ? { meta: { nextCursor: encodeCursor(last.createdAt, last.id) } }
        : {}),
    };
  }

  async transitionReport(
    reportId: string,
    input: TransitionGamblingReportDto,
    moderator: ReportingActor,
    idempotencyKey: string,
  ): Promise<GamblingReportDetailDto> {
    if (input.officialReference) {
      assertNoRawHtml(input.officialReference);
    }

    const requiresOfficialProof =
      input.toStatus === 'FORWARDED' || input.toStatus === 'EXTERNAL_UPDATE';
    if (
      requiresOfficialProof &&
      (!input.forwardingChannel ||
        !input.officialReference ||
        input.officialReference.trim().length < 3)
    ) {
      throw new UnprocessableEntityException();
    }

    const requestHash = sha256Hex(
      JSON.stringify({
        reportId,
        revision: input.revision,
        toStatus: input.toStatus,
        reasonCode: input.reasonCode,
        forwardingChannel: input.forwardingChannel ?? null,
        officialReference: input.officialReference?.trim() ?? null,
      }),
    );

    const prisma = this.database.getClient();

    const existingKey = await prisma.idempotencyKey.findUnique({
      where: {
        userId_operation_key: {
          userId: moderator.profileId,
          operation: 'reporting.transition',
          key: idempotencyKey,
        },
      },
    });
    if (existingKey) {
      if (
        existingKey.requestHash !== requestHash ||
        existingKey.resourceId !== reportId
      ) {
        throw new ConflictException();
      }
      const existingReport = (await prisma.gamblingReport.findUnique({
        where: { id: reportId },
        include: {
          evidences: { orderBy: { uploadedAt: 'asc' } },
          statusHistories: { orderBy: { createdAt: 'asc' } },
        },
      })) as ReportRecordWithRelations | null;
      if (!existingReport) throw new NotFoundException();
      return this.mapDetail(existingReport);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const current = (await tx.gamblingReport.findUnique({
        where: { id: reportId },
        include: {
          evidences: { orderBy: { uploadedAt: 'asc' } },
          statusHistories: { orderBy: { createdAt: 'asc' } },
        },
      })) as ReportRecordWithRelations | null;

      if (!current) {
        throw new NotFoundException();
      }
      if (current.reporterId === moderator.profileId) {
        throw new ForbiddenException();
      }
      if (current.revision !== input.revision) {
        throw new ConflictException();
      }
      if (!canTransitionReportStatus(current.status, input.toStatus)) {
        throw new UnprocessableEntityException();
      }

      const nextOfficialRefCiphertext = input.officialReference
        ? encryptReportField(
            'official-ref',
            input.officialReference.trim(),
            reportId,
          )
        : current.officialReferenceCiphertext;

      const nextChannel = input.forwardingChannel ?? current.forwardingChannel;

      const updateResult = await tx.gamblingReport.updateMany({
        where: { id: reportId, revision: input.revision },
        data: {
          status: input.toStatus,
          revision: { increment: 1 },
          forwardingChannel: nextChannel,
          officialReferenceCiphertext: nextOfficialRefCiphertext,
        },
      });
      if (updateResult.count === 0) {
        throw new ConflictException();
      }

      await tx.reportStatusHistory.create({
        data: {
          id: randomUUID(),
          reportId,
          actorId: moderator.profileId,
          fromStatus: current.status,
          toStatus: input.toStatus,
          reasonCode: input.reasonCode,
        },
      });

      const now = new Date();

      await tx.idempotencyKey.create({
        data: {
          userId: moderator.profileId,
          operation: 'reporting.transition',
          key: idempotencyKey,
          requestHash,
          resourceId: reportId,
          resultStatus: 200,
          expiresAt: new Date(now.getTime() + IDEMPOTENCY_TTL_MS),
        },
      });

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          actorId: moderator.profileId,
          action: 'report.status_changed',
          entityType: 'gambling_report',
          entityId: reportId,
          requestId: moderator.requestId,
          occurredAt: now,
          metadata: {
            fromStatus: current.status,
            toStatus: input.toStatus,
            reasonCode: input.reasonCode,
            reviewedRevision: current.revision,
            hasOfficialReference: Boolean(nextOfficialRefCiphertext),
          },
        },
      });

      if (current.reporterId) {
        await emitNeutralNotification(tx, {
          recipientId: current.reporterId,
          type: 'REPORT_STATUS_UPDATED',
          entityId: reportId,
          actionHref: '/laporan-saya',
          now,
        });
      }

      return (await tx.gamblingReport.findUnique({
        where: { id: reportId },
        include: {
          evidences: { orderBy: { uploadedAt: 'asc' } },
          statusHistories: { orderBy: { createdAt: 'asc' } },
        },
      })) as ReportRecordWithRelations;
    });

    return this.mapDetail(updated);
  }
}
