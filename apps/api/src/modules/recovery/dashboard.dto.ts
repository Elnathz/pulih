import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';
import {
  CheckinTrigger,
  GamblingStatus,
} from '../../generated/prisma/enums.js';
import { CrisisReferralDto } from '../intervention/intervention.dto.js';
import { RecoverySummaryDto } from './recovery.dto.js';

export const dashboardWindowDays = [7, 30, 60, 90] as const;
export type DashboardWindowDays = (typeof dashboardWindowDays)[number];

export const dashboardActionCodes = [
  'IMMEDIATE_HELP',
  'DAILY_CHECKIN',
  'RELAPSE_REFLECTION',
  'FINANCE_PLAN',
  'ACTIVE_KARYA',
  'SCHEDULED_HELP',
] as const;
export type DashboardActionCode = (typeof dashboardActionCodes)[number];

export const dashboardReasonCodes = [
  'ALWAYS_AVAILABLE_SUPPORT',
  'TODAY_CHECKIN_EMPTY',
  'RECENT_GAMBLING_REPORTED',
] as const;
export type DashboardReasonCode = (typeof dashboardReasonCodes)[number];

export const dashboardActionSources = [
  'SYSTEM_SUPPORT',
  'RECOVERY_CHECKINS',
  'FINANCE',
  'KARYA',
  'CONSULTATION',
] as const;
export type DashboardActionSource = (typeof dashboardActionSources)[number];

export class DashboardQueryDto {
  @ApiPropertyOptional({
    enum: [...dashboardWindowDays],
    default: 30,
    type: 'integer',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,2}$/.test(value)
      ? Number(value)
      : value,
  )
  @IsIn([...dashboardWindowDays])
  windowDays: DashboardWindowDays = 30;
}

export class DashboardRecoveryDto extends RecoverySummaryDto {
  @ApiProperty({ enum: GamblingStatus, nullable: true })
  todayStatus!: GamblingStatus | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  recentRelapseDate!: string | null;

  @ApiProperty({
    description: 'Preferensi menyembunyikan angka streak di UI tanpa menghapus hitungan backend (D-036).',
  })
  hideStreak!: boolean;
}

export class TriggerCountDto {
  @ApiProperty({ enum: CheckinTrigger })
  trigger!: CheckinTrigger;

  @ApiProperty({ type: 'integer' })
  count!: number;
}

export class DashboardTriggerPatternDto {
  @ApiProperty()
  sufficientData!: boolean;

  @ApiProperty({ type: 'integer' })
  minRequired!: number;

  @ApiProperty({ type: 'integer' })
  sampleSize!: number;

  @ApiProperty({ enum: [...dashboardWindowDays], type: 'integer' })
  windowDays!: DashboardWindowDays;

  @ApiProperty({ type: [TriggerCountDto] })
  topTriggers!: TriggerCountDto[];

  @ApiProperty({ enum: ['SELF_REPORT_CHECKINS'] })
  source!: 'SELF_REPORT_CHECKINS';

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedAt!: string | null;
}

export class DashboardJedaDto {
  @ApiProperty()
  consentActive!: boolean;

  @ApiProperty({ type: 'integer' })
  totalSessions!: number;

  @ApiProperty({ type: 'integer' })
  sessionsInWindow!: number;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastSessionAt!: string | null;

  @ApiProperty({ enum: CheckinTrigger, nullable: true })
  lastTrigger!: CheckinTrigger | null;
}

export class DashboardKaryaDto {
  @ApiProperty()
  available!: boolean;

  @ApiProperty({ type: 'integer', nullable: true })
  activeAssignmentsCount!: number | null;

  @ApiProperty({ type: String, nullable: true })
  confirmedIncomeIdr!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedAt!: string | null;
}

export class DashboardFinanceDto {
  @ApiProperty()
  available!: boolean;

  @ApiProperty({ type: 'integer', nullable: true })
  goalsCount!: number | null;

  @ApiProperty({ type: String, nullable: true })
  actualGoalsTotalIdr!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedAt!: string | null;
}

export class DashboardConsultationDto {
  @ApiProperty()
  available!: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  nextAppointmentAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  updatedAt!: string | null;
}

export class DashboardActionDto {
  @ApiProperty({ enum: [...dashboardActionCodes] })
  code!: DashboardActionCode;

  @ApiProperty({ type: 'integer' })
  priority!: number;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty()
  route!: string;

  @ApiProperty()
  dismissible!: boolean;

  @ApiProperty({ enum: [...dashboardReasonCodes] })
  reasonCode!: DashboardReasonCode;

  @ApiProperty()
  reasonLabel!: string;

  @ApiProperty({ enum: [...dashboardActionSources] })
  source!: DashboardActionSource;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class DashboardDto {
  @ApiProperty({ type: String, format: 'date' })
  localToday!: string;

  @ApiProperty({ type: String, format: 'date' })
  asOfDate!: string;

  @ApiProperty()
  timezone!: string;

  @ApiProperty({ enum: [...dashboardWindowDays], type: 'integer' })
  windowDays!: DashboardWindowDays;

  @ApiProperty({ type: String, format: 'date-time' })
  generatedAt!: string;

  @ApiProperty({ type: DashboardRecoveryDto })
  recovery!: DashboardRecoveryDto;

  @ApiProperty({ type: DashboardTriggerPatternDto })
  triggerPattern!: DashboardTriggerPatternDto;

  @ApiProperty({ type: DashboardJedaDto })
  jeda!: DashboardJedaDto;

  @ApiProperty({ type: DashboardKaryaDto })
  karya!: DashboardKaryaDto;

  @ApiProperty({ type: DashboardFinanceDto })
  finance!: DashboardFinanceDto;

  @ApiProperty({ type: DashboardConsultationDto })
  consultation!: DashboardConsultationDto;

  @ApiProperty({ type: CrisisReferralDto })
  crisisReferral!: CrisisReferralDto;

  @ApiProperty({ type: [DashboardActionDto] })
  actions!: DashboardActionDto[];

  @ApiProperty()
  disclaimer!: string;
}

export class DashboardEnvelopeDto {
  @ApiProperty({ type: DashboardDto })
  data!: DashboardDto;
}
