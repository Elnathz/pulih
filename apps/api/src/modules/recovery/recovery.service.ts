import {
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../database/prisma.service.js';
import {
  calendarRange,
  checkEditWindow,
  civilDate,
  dateLabel,
  localToday,
} from './recovery-date.js';
import type {
  CheckinEntryDto,
  PutCheckinDto,
  RecoverySummaryDto,
} from './recovery.dto.js';
import {
  checkinRequestHash,
  decryptCheckinNote,
  encryptCheckinNote,
} from './recovery-note.js';

const operation = 'recovery.checkin.put';
const idempotencyLifetime = 86_400_000;

export interface RecoveryActor {
  profileId: string;
  authUserId: string;
  requestId: string;
}

type SummaryNumbers = Pick<
  RecoverySummaryDto,
  | 'asOfDate'
  | 'checkinStreak'
  | 'confirmedNoStreak'
  | 'totalCheckins'
  | 'confirmedNoDays'
  | 'skippedDays'
  | 'emptyDays'
>;

export async function readSummary(
  tx: Prisma.TransactionClient,
  userId: string,
  today: Date,
): Promise<SummaryNumbers> {
  const todayLabel = dateLabel(today);
  const [summary] = await tx.$queryRaw<SummaryNumbers[]>`
    WITH owned AS (
      SELECT local_date, gambling_status FROM pulih_private.daily_checkins WHERE user_id = ${userId}::uuid
    ), anchor AS (
      SELECT CASE WHEN EXISTS (SELECT 1 FROM owned WHERE local_date = ${todayLabel}::date)
        THEN ${todayLabel}::date ELSE ${todayLabel}::date - 1 END AS day
    ), history AS (
      SELECT local_date, gambling_status, day,
             row_number() OVER (ORDER BY local_date DESC)::int AS seq
      FROM owned CROSS JOIN anchor WHERE local_date <= day
    ), streaks AS (
      SELECT count(*) FILTER (WHERE local_date = day - (seq - 1))::int AS checkin,
             (coalesce(min(seq) FILTER (WHERE gambling_status <> 'NO' OR local_date <> day - (seq - 1)),
               count(*) + 1) - 1)::int AS confirmed_no,
             min(local_date) AS first_date, count(*)::int AS dated_count
      FROM history
    ), totals AS (
      SELECT count(*)::int AS checkins,
             count(*) FILTER (WHERE gambling_status = 'NO')::int AS no_days,
             count(*) FILTER (WHERE gambling_status = 'SKIP')::int AS skipped
      FROM owned
    )
    SELECT to_char(day,'YYYY-MM-DD') AS "asOfDate", checkin AS "checkinStreak",
           confirmed_no AS "confirmedNoStreak", checkins AS "totalCheckins", no_days AS "confirmedNoDays",
           skipped AS "skippedDays", coalesce(day - first_date + 1 - dated_count,0)::int AS "emptyDays"
    FROM anchor CROSS JOIN streaks CROSS JOIN totals`;
  return summary;
}

export async function withMilestones(
  tx: Prisma.TransactionClient,
  userId: string,
  today: Date,
  summary: SummaryNumbers,
) {
  const milestones = await tx.userMilestone.findMany({
    where: { userId },
    select: {
      unlockedAt: true,
      milestone: { select: { code: true, threshold: true, label: true } },
    },
    orderBy: [{ milestone: { threshold: 'asc' } }, { milestoneId: 'asc' }],
  });
  const localToday = dateLabel(today);
  return {
    ...summary,
    localToday,
    todayProvisional: summary.asOfDate !== localToday,
    milestones: milestones.map((row) => ({
      code: row.milestone.code,
      threshold: row.milestone.threshold,
      label: row.milestone.label,
      unlockedAt: row.unlockedAt.toISOString(),
    })),
  };
}

@Injectable()
export class RecoveryService {
  constructor(private readonly database: PrismaService) {}

  async list(
    userId: string,
    from: string,
    to: string,
  ): Promise<CheckinEntryDto[]> {
    const localDate = calendarRange(from, to);
    return this.withDatabase(async () => {
      const rows = await this.database.getClient().dailyCheckin.findMany({
        where: { userId, localDate },
        orderBy: { localDate: 'asc' },
        select: {
          localDate: true,
          timezoneAtEntry: true,
          gamblingStatus: true,
          urgeLevel: true,
          triggers: true,
          noteCiphertext: true,
          revision: true,
        },
      });
      return rows.map(({ noteCiphertext, localDate: date, ...row }) => {
        const label = dateLabel(date);
        return {
          ...row,
          localDate: label,
          note:
            noteCiphertext === null
              ? null
              : decryptCheckinNote(noteCiphertext, userId, label),
        };
      });
    });
  }

  async summary(userId: string, timezone: string): Promise<RecoverySummaryDto> {
    const today = localToday(timezone, new Date());
    return this.withDatabase(async () =>
      this.database
        .getClient()
        .$transaction(
          async (tx) =>
            withMilestones(
              tx,
              userId,
              today,
              await readSummary(tx, userId, today),
            ),
          { isolationLevel: 'RepeatableRead' },
        ),
    );
  }

  async save(
    date: string,
    input: PutCheckinDto,
    actor: RecoveryActor,
    key: string,
  ) {
    const localDate = civilDate(date);
    const userId = actor.profileId;
    const fields = {
      gamblingStatus: input.gamblingStatus,
      urgeLevel: input.urgeLevel ?? null,
      triggers: [...(input.triggers ?? [])].sort(),
    };
    const note = input.note || null;
    const hash = checkinRequestHash([
      userId,
      date,
      input.revision,
      fields,
      note,
    ]);
    const ledgerWhere = { userId, operation, key };

    return this.withDatabase(async () =>
      this.database.getClient().$transaction(async (tx) => {
        const [profile] = await tx.$queryRaw<{ timezone: string }[]>`
        SELECT timezone FROM pulih_private.profiles
        WHERE id = ${userId}::uuid AND auth_user_id = ${actor.authUserId}::uuid
          AND status = 'ACTIVE' AND adult_confirmed_at IS NOT NULL FOR UPDATE`;
        if (!profile) throw new ForbiddenException();
        const [access] = await tx.$queryRaw<{ permitted: boolean }[]>`
        SELECT EXISTS (
          SELECT 1 FROM pulih_private.user_roles ur JOIN pulih_private.roles r ON r.id = ur.role_id
          WHERE ur.user_id = ${userId}::uuid AND r.code = 'USER'
        ) AND (SELECT count(*) FROM pulih_private.consents
          WHERE user_id = ${userId}::uuid AND purpose IN ('terms','privacy') AND revoked_at IS NULL) = 2 AS permitted`;
        if (!access.permitted) throw new ForbiddenException();

        const now = new Date();
        const today = localToday(profile.timezone, now);
        await tx.idempotencyKey.deleteMany({
          where: { userId, operation, expiresAt: { lte: now } },
        });
        const prior = await tx.idempotencyKey.findUnique({
          where: { userId_operation_key: ledgerWhere },
        });
        const where = { userId_localDate: { userId, localDate } };
        const current = await tx.dailyCheckin.findUnique({
          where,
          select: { id: true, revision: true },
        });
        if (prior) {
          if (
            prior.requestHash !== hash ||
            !current ||
            current.id !== prior.resourceId ||
            current.revision !== input.revision + 1
          )
            throw new ConflictException();
          const summary = await readSummary(tx, userId, today);
          return {
            ...(await withMilestones(tx, userId, today, summary)),
            localDate: date,
            revision: current.revision,
          };
        }
        checkEditWindow(localDate, today);
        if ((current?.revision ?? 0) !== input.revision)
          throw new ConflictException();

        const data = {
          ...fields,
          noteCiphertext:
            note === null ? null : encryptCheckinNote(note, userId, date),
        };
        const saved = current
          ? await tx.dailyCheckin.update({
              where: { id: current.id, revision: input.revision },
              data: { ...data, revision: { increment: 1 } },
              select: { id: true, revision: true },
            })
          : await tx.dailyCheckin.create({
              data: {
                ...data,
                userId,
                localDate,
                timezoneAtEntry: profile.timezone,
              },
              select: { id: true, revision: true },
            });
        await tx.idempotencyKey.create({
          data: {
            ...ledgerWhere,
            requestHash: hash,
            resourceId: saved.id,
            resultStatus: 200,
            expiresAt: new Date(now.getTime() + idempotencyLifetime),
          },
        });
        await tx.auditLog.create({
          data: {
            actorId: userId,
            requestId: actor.requestId,
            occurredAt: now,
            action: current ? 'checkin_updated' : 'checkin_created',
            entityType: 'daily_checkin',
            entityId: saved.id,
            metadata: { revision: saved.revision },
          },
        });
        const summary = await readSummary(tx, userId, today);
        await tx.$executeRaw`
        INSERT INTO pulih_private.user_milestones (user_id,milestone_id,unlocked_at)
        SELECT ${userId}::uuid, id, ${now} FROM pulih_private.milestones
        WHERE enabled AND threshold <= ${summary.totalCheckins}
        ON CONFLICT (user_id,milestone_id) DO NOTHING`;
        return {
          ...(await withMilestones(tx, userId, today, summary)),
          localDate: date,
          revision: saved.revision,
        };
      }),
    );
  }

  private async withDatabase<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof HttpException) throw error;
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error.code === 'P2002' || error.code === 'P2025')
      )
        throw new ConflictException();
      throw new ServiceUnavailableException();
    }
  }
}
