import {
  HttpException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { buildCrisisReferral } from '../intervention/intervention-rules.js';
import { dateLabel, localToday } from './recovery-date.js';
import { readSummary, withMilestones } from './recovery.service.js';
import {
  buildDashboardActions,
  buildTriggerPattern,
  DASHBOARD_DISCLAIMER,
} from './dashboard-rules.js';
import type { DashboardDto, DashboardWindowDays } from './dashboard.dto.js';

const dayMilliseconds = 86_400_000;

function shiftUtcDays(base: Date, deltaDays: number): Date {
  return new Date(base.getTime() + deltaDays * dayMilliseconds);
}

@Injectable()
export class DashboardService {
  constructor(private readonly database: PrismaService) {}

  async getDashboard(
    userId: string,
    timezone: string,
    windowDays: DashboardWindowDays,
    hideStreak = false,
  ): Promise<DashboardDto> {
    const now = new Date();
    const generatedAt = now.toISOString();
    const today = localToday(timezone, now);
    const todayLabel = dateLabel(today);
    const windowStart = shiftUtcDays(today, -(windowDays - 1));
    const relapseWindowStart = shiftUtcDays(today, -6);
    const jedaWindowStart = new Date(
      now.getTime() - windowDays * dayMilliseconds,
    );

    try {
      return await this.database.getClient().$transaction(
        async (tx) => {
          const summary = await readSummary(tx, userId, today);
          const recoverySummary = await withMilestones(
            tx,
            userId,
            today,
            summary,
          );

          const windowCheckins = await tx.dailyCheckin.findMany({
            where: {
              userId,
              localDate: { gte: windowStart, lte: today },
            },
            select: {
              localDate: true,
              gamblingStatus: true,
              triggers: true,
            },
            orderBy: { localDate: 'desc' },
          });

          const todayEntry = windowCheckins.find(
            (row) => dateLabel(row.localDate) === todayLabel,
          );
          const todayStatus = todayEntry?.gamblingStatus ?? null;

          const recentRelapseRow = windowCheckins.find(
            (row) =>
              row.gamblingStatus === 'YES' &&
              row.localDate.getTime() >= relapseWindowStart.getTime(),
          );
          const recentRelapseDate = recentRelapseRow
            ? dateLabel(recentRelapseRow.localDate)
            : null;

          const triggerPattern = buildTriggerPattern(
            windowCheckins,
            windowDays,
          );

          const [
            interventionConsent,
            totalSessions,
            sessionsInWindow,
            lastSession,
          ] = await Promise.all([
            tx.consent.findFirst({
              where: { userId, purpose: 'intervention', revokedAt: null },
              select: { id: true },
            }),
            tx.interventionSession.count({ where: { userId } }),
            tx.interventionSession.count({
              where: { userId, createdAt: { gte: jedaWindowStart } },
            }),
            tx.interventionSession.findFirst({
              where: { userId },
              orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
              select: { createdAt: true, triggerCode: true },
            }),
          ]);

          const actions = buildDashboardActions({
            todayStatus,
            recentRelapseDate,
            generatedAt,
          });

          return {
            localToday: recoverySummary.localToday,
            asOfDate: recoverySummary.asOfDate,
            timezone,
            windowDays,
            generatedAt,
            recovery: {
              ...recoverySummary,
              todayStatus,
              recentRelapseDate,
              hideStreak,
            },
            triggerPattern,
            jeda: {
              consentActive: interventionConsent !== null,
              totalSessions,
              sessionsInWindow,
              lastSessionAt: lastSession
                ? lastSession.createdAt.toISOString()
                : null,
              lastTrigger: lastSession ? lastSession.triggerCode : null,
            },
            karya: {
              available: false,
              activeAssignmentsCount: null,
              confirmedIncomeIdr: null,
              updatedAt: null,
            },
            finance: {
              available: false,
              goalsCount: null,
              actualGoalsTotalIdr: null,
              updatedAt: null,
            },
            consultation: {
              available: false,
              nextAppointmentAt: null,
              updatedAt: null,
            },
            crisisReferral: buildCrisisReferral(false),
            actions,
            disclaimer: DASHBOARD_DISCLAIMER,
          };
        },
        { isolationLevel: 'RepeatableRead' },
      );
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException();
    }
  }
}
