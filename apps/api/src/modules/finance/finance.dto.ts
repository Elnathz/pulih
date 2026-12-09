import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  DebtStatus,
  FinancialGoalStatus,
  TransactionDirection,
  TransactionSourceType,
} from '../../generated/prisma/enums.js';
import { datePattern } from '../recovery/recovery-date.js';
import type { DebtProjectionKind } from './finance-rules.js';

export const debtProjectionKinds: readonly DebtProjectionKind[] = [
  'PAID',
  'BUDGET_DEFICIT',
  'PRINCIPAL_ONLY_NO_INTEREST',
  'INTEREST_NOT_PROJECTED',
];

export class FinanceCategoriesQueryDto {
  @ApiPropertyOptional({ enum: TransactionDirection })
  @IsOptional()
  @IsEnum(TransactionDirection)
  direction?: TransactionDirection;
}

export class FinanceTransactionsQueryDto {
  @ApiPropertyOptional({ type: String, format: 'date', example: '2026-12-01' })
  @IsOptional()
  @Matches(datePattern)
  from?: string;

  @ApiPropertyOptional({ type: String, format: 'date', example: '2026-12-04' })
  @IsOptional()
  @Matches(datePattern)
  to?: string;

  @ApiPropertyOptional({ enum: TransactionDirection })
  @IsOptional()
  @IsEnum(TransactionDirection)
  direction?: TransactionDirection;

  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ type: Boolean, default: false })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' || value === true
      ? true
      : value === 'false' || value === false
        ? false
        : value,
  )
  @IsBoolean()
  includeVoided: boolean = false;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,2}$/.test(value) ? Number(value) : value,
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ type: String, maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  cursor?: string;
}

export class FinanceSummaryQueryDto {
  @ApiPropertyOptional({ type: String, format: 'date', example: '2026-12-01' })
  @IsOptional()
  @Matches(datePattern)
  from?: string;

  @ApiPropertyOptional({ type: String, format: 'date', example: '2026-12-04' })
  @IsOptional()
  @Matches(datePattern)
  to?: string;
}

export class CreateTransactionDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ enum: TransactionDirection })
  @IsEnum(TransactionDirection)
  direction!: TransactionDirection;

  @ApiProperty({
    type: String,
    example: '250000',
    description: 'Strictly positive integer IDR string without separators or decimals',
  })
  @IsString()
  @MaxLength(32)
  amountIdr!: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-03' })
  @Matches(datePattern)
  occurredOn!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class VoidTransactionDto {
  @ApiProperty({ type: String, minLength: 3, maxLength: 250 })
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  reason!: string;

  @ApiPropertyOptional({ type: () => CreateTransactionDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateTransactionDto)
  replacement?: CreateTransactionDto;
}

export class FinanceCategoryItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  code!: string;

  @ApiProperty({ type: String })
  label!: string;

  @ApiProperty({ enum: TransactionDirection })
  direction!: TransactionDirection;

  @ApiProperty({ type: Boolean })
  isGamblingRelated!: boolean;

  @ApiProperty({ type: Boolean })
  isSystem!: boolean;
}

export class FinanceCategoryListEnvelopeDto {
  @ApiProperty({ type: () => [FinanceCategoryItemDto] })
  data!: FinanceCategoryItemDto[];
}

export class FinanceTransactionCategoryRefDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  code!: string;

  @ApiProperty({ type: String })
  label!: string;

  @ApiProperty({ enum: TransactionDirection })
  direction!: TransactionDirection;

  @ApiProperty({ type: Boolean })
  isGamblingRelated!: boolean;
}

export class FinanceTransactionItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: () => FinanceTransactionCategoryRefDto })
  category!: FinanceTransactionCategoryRefDto;

  @ApiProperty({ enum: TransactionDirection })
  direction!: TransactionDirection;

  @ApiProperty({ type: String, example: '250000' })
  amountIdr!: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-03' })
  occurredOn!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ enum: TransactionSourceType })
  sourceType!: TransactionSourceType;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  sourceId!: string | null;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  voidedAt!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  voidReason!: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  replacementOf!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class FinanceTransactionEnvelopeDto {
  @ApiProperty({ type: () => FinanceTransactionItemDto })
  data!: FinanceTransactionItemDto;
}

export class FinanceCursorMetaDto {
  @ApiPropertyOptional({ type: String, nullable: true })
  nextCursor!: string | null;
}

export class FinanceTransactionListEnvelopeDto {
  @ApiProperty({ type: () => [FinanceTransactionItemDto] })
  data!: FinanceTransactionItemDto[];

  @ApiProperty({ type: () => FinanceCursorMetaDto })
  meta!: FinanceCursorMetaDto;
}

export class VoidTransactionResultDto {
  @ApiProperty({ type: () => FinanceTransactionItemDto })
  voided!: FinanceTransactionItemDto;

  @ApiPropertyOptional({
    type: () => FinanceTransactionItemDto,
    nullable: true,
  })
  replacement!: FinanceTransactionItemDto | null;
}

export class VoidTransactionEnvelopeDto {
  @ApiProperty({ type: () => VoidTransactionResultDto })
  data!: VoidTransactionResultDto;
}

export class FinanceCategorySummaryDto {
  @ApiProperty({ type: String, format: 'uuid' })
  categoryId!: string;

  @ApiProperty({ type: String })
  categoryCode!: string;

  @ApiProperty({ type: String })
  categoryLabel!: string;

  @ApiProperty({ enum: TransactionDirection })
  direction!: TransactionDirection;

  @ApiProperty({ type: Boolean })
  isGamblingRelated!: boolean;

  @ApiProperty({ type: String })
  totalIdr!: string;

  @ApiProperty({ type: 'integer' })
  count!: number;
}

export class FinanceSummaryDto {
  @ApiProperty({ type: String, format: 'date' })
  from!: string;

  @ApiProperty({ type: String, format: 'date' })
  to!: string;

  @ApiProperty({ type: String })
  totalIncomeIdr!: string;

  @ApiProperty({ type: String })
  totalExpenseIdr!: string;

  @ApiProperty({ type: String })
  netCashflowIdr!: string;

  @ApiProperty({ type: Boolean })
  isDeficit!: boolean;

  @ApiProperty({ type: String })
  gamblingExpenseIdr!: string;

  @ApiProperty({ type: 'integer' })
  activeCount!: number;

  @ApiProperty({ type: () => [FinanceCategorySummaryDto] })
  byCategory!: FinanceCategorySummaryDto[];

  @ApiProperty({ type: String })
  disclaimer!: string;
}

export class FinanceSummaryEnvelopeDto {
  @ApiProperty({ type: () => FinanceSummaryDto })
  data!: FinanceSummaryDto;
}

export class FinanceDebtsQueryDto {
  @ApiPropertyOptional({ enum: DebtStatus })
  @IsOptional()
  @IsEnum(DebtStatus)
  status?: DebtStatus;
}

export class CreateDebtDto {
  @ApiProperty({
    type: String,
    minLength: 2,
    maxLength: 80,
    description: 'Alias kreditur pribadi (bukan nomor rekening atau kredensial).',
  })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  creditorAlias!: string;

  @ApiProperty({ type: String, example: '6000000' })
  @IsString()
  @MaxLength(32)
  initialAmountIdr!: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, maximum: 100000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100_000)
  interestBps?: number;

  @ApiPropertyOptional({ type: String, example: '0' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  feesIdr?: string;

  @ApiPropertyOptional({ type: String, format: 'date', example: '2027-08-01' })
  @IsOptional()
  @Matches(datePattern)
  dueOn?: string;
}

export class RecordDebtPaymentDto {
  @ApiProperty({ type: String, example: '750000' })
  @IsString()
  @MaxLength(32)
  principalIdr!: string;

  @ApiPropertyOptional({ type: String, example: '0' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  interestIdr?: string;

  @ApiPropertyOptional({ type: String, example: '0' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  feeIdr?: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-04' })
  @Matches(datePattern)
  paidOn!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class VoidFinanceRecordDto {
  @ApiProperty({ type: String, minLength: 3, maxLength: 250 })
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  reason!: string;
}

export class DebtProjectionQueryDto {
  @ApiPropertyOptional({ type: String, example: '750000' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  monthlyAllocationIdr?: string;

  @ApiPropertyOptional({ type: String, example: '5000000' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  monthlyIncomeIdr?: string;

  @ApiPropertyOptional({ type: String, example: '2500000' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  essentialsIdr?: string;

  @ApiPropertyOptional({ type: String, example: '500000' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  reserveIdr?: string;

  @ApiPropertyOptional({ type: String, example: '500000' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  mandatoryObligationsIdr?: string;
}

export class DebtPaymentItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  debtId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  transactionId!: string;

  @ApiProperty({ type: String })
  principalIdr!: string;

  @ApiProperty({ type: String })
  interestIdr!: string;

  @ApiProperty({ type: String })
  feeIdr!: string;

  @ApiProperty({ type: String })
  totalPaidIdr!: string;

  @ApiProperty({ type: String, format: 'date' })
  paidOn!: string;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  voidedAt!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  voidReason!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class DebtItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  creditorAlias!: string;

  @ApiProperty({ type: String })
  initialAmountIdr!: string;

  @ApiProperty({ type: String })
  outstandingIdr!: string;

  @ApiPropertyOptional({ type: 'integer', nullable: true })
  interestBps!: number | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  feesIdr!: string | null;

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  dueOn!: string | null;

  @ApiProperty({ enum: DebtStatus })
  status!: DebtStatus;

  @ApiProperty({ type: () => [DebtPaymentItemDto] })
  payments!: DebtPaymentItemDto[];

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class DebtEnvelopeDto {
  @ApiProperty({ type: () => DebtItemDto })
  data!: DebtItemDto;
}

export class DebtListEnvelopeDto {
  @ApiProperty({ type: () => [DebtItemDto] })
  data!: DebtItemDto[];
}

export class DebtPaymentActionResultDto {
  @ApiProperty({ type: () => DebtItemDto })
  debt!: DebtItemDto;

  @ApiProperty({ type: () => DebtPaymentItemDto })
  payment!: DebtPaymentItemDto;
}

export class DebtPaymentActionEnvelopeDto {
  @ApiProperty({ type: () => DebtPaymentActionResultDto })
  data!: DebtPaymentActionResultDto;
}

export class DebtProjectionDto {
  @ApiProperty({ type: String, format: 'uuid' })
  debtId!: string;

  @ApiProperty({ enum: debtProjectionKinds })
  projectionKind!: DebtProjectionKind;

  @ApiProperty({ type: Boolean })
  isEstimate!: boolean;

  @ApiProperty({ type: Boolean })
  isDeficit!: boolean;

  @ApiProperty({ type: String })
  outstandingIdr!: string;

  @ApiProperty({ type: String })
  availableIdr!: string;

  @ApiPropertyOptional({ type: 'integer', nullable: true })
  estimatedMonths!: number | null;

  @ApiProperty({ type: String })
  label!: string;

  @ApiProperty({ type: String })
  disclaimer!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  supportReferral!: string | null;
}

export class DebtProjectionEnvelopeDto {
  @ApiProperty({ type: () => DebtProjectionDto })
  data!: DebtProjectionDto;
}

export class FinanceGoalsQueryDto {
  @ApiPropertyOptional({ enum: FinancialGoalStatus })
  @IsOptional()
  @IsEnum(FinancialGoalStatus)
  status?: FinancialGoalStatus;
}

export class CreateFinancialGoalDto {
  @ApiProperty({ type: String, minLength: 2, maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ type: String, example: '3000000' })
  @IsString()
  @MaxLength(32)
  targetIdr!: string;
}

export class UpdateFinancialGoalDto {
  @ApiPropertyOptional({ type: String, minLength: 2, maxLength: 80 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional({ type: String, example: '3000000' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  targetIdr?: string;

  @ApiPropertyOptional({ enum: FinancialGoalStatus })
  @IsOptional()
  @IsEnum(FinancialGoalStatus)
  status?: FinancialGoalStatus;
}

export class RecordGoalAllocationDto {
  @ApiProperty({ type: String, example: '500000' })
  @IsString()
  @MaxLength(32)
  amountIdr!: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-04' })
  @Matches(datePattern)
  allocatedOn!: string;
}

export class GoalAllocationItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  goalId!: string;

  @ApiProperty({ type: String })
  amountIdr!: string;

  @ApiProperty({ type: String, format: 'date' })
  allocatedOn!: string;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  voidedAt!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  voidReason!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class FinancialGoalItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  name!: string;

  @ApiProperty({ type: String })
  targetIdr!: string;

  @ApiProperty({ enum: FinancialGoalStatus })
  status!: FinancialGoalStatus;

  @ApiProperty({ type: String })
  allocatedTotalIdr!: string;

  @ApiProperty({ type: String })
  remainingIdr!: string;

  @ApiProperty({ type: 'integer' })
  displayPercent!: number;

  @ApiProperty({ type: 'integer' })
  rawPercent!: number;

  @ApiProperty({ type: Boolean })
  isTargetReached!: boolean;

  @ApiProperty({ type: () => [GoalAllocationItemDto] })
  allocations!: GoalAllocationItemDto[];

  @ApiProperty({ type: String })
  disclaimer!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class FinancialGoalEnvelopeDto {
  @ApiProperty({ type: () => FinancialGoalItemDto })
  data!: FinancialGoalItemDto;
}

export class FinancialGoalListEnvelopeDto {
  @ApiProperty({ type: () => [FinancialGoalItemDto] })
  data!: FinancialGoalItemDto[];
}

export class GoalAllocationActionResultDto {
  @ApiProperty({ type: () => FinancialGoalItemDto })
  goal!: FinancialGoalItemDto;

  @ApiProperty({ type: () => GoalAllocationItemDto })
  allocation!: GoalAllocationItemDto;
}

export class GoalAllocationActionEnvelopeDto {
  @ApiProperty({ type: () => GoalAllocationActionResultDto })
  data!: GoalAllocationActionResultDto;
}

export class ImportKaryaPaymentDto {
  @ApiProperty({
    type: Boolean,
    description:
      'Konfirmasi eksplisit pekerja untuk mengimpor pembayaran Karya terkonfirmasi ke catatan keuangan pribadi. Wajib true.',
  })
  @IsBoolean()
  confirmImport!: boolean;

  @ApiPropertyOptional({ type: String, format: 'date', example: '2026-12-04' })
  @IsOptional()
  @Matches(datePattern)
  occurredOn?: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ImportKaryaPaymentResultDto {
  @ApiProperty({ type: () => FinanceTransactionItemDto })
  transaction!: FinanceTransactionItemDto;

  @ApiProperty({ type: String, format: 'uuid' })
  paymentId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  assignmentId!: string;

  @ApiProperty({ type: Boolean })
  alreadyImported!: boolean;
}

export class ImportKaryaPaymentEnvelopeDto {
  @ApiProperty({ type: () => ImportKaryaPaymentResultDto })
  data!: ImportKaryaPaymentResultDto;
}

export class FinanceKaryaImportItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  paymentId!: string;

  @ApiProperty({ type: String, format: 'uuid' })
  assignmentId!: string;

  @ApiProperty({ type: String })
  titleSnapshot!: string;

  @ApiProperty({ type: String, example: '150000' })
  amountIdr!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  confirmedAt!: string;

  @ApiProperty({ type: Boolean })
  demoOnlySnapshot!: boolean;

  @ApiProperty({ type: Boolean })
  canImport!: boolean;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  importedTransactionId!: string | null;
}

export class FinanceKaryaImportListEnvelopeDto {
  @ApiProperty({ type: () => [FinanceKaryaImportItemDto] })
  data!: FinanceKaryaImportItemDto[];
}

export class PaydayQueryDto {
  @ApiPropertyOptional({
    type: String,
    example: '2026-12',
    description: 'Siklus bulanan format YYYY-MM (default bulan lokal timezone profil).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  cycleMonth?: string;
}

export class PaydayPlanItemInputDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'ID item eksisting bila memperbarui item lama; kosongkan untuk membuat item baru.',
  })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ type: String, minLength: 2, maxLength: 80, example: 'Kebutuhan pokok rumah tangga' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  label!: string;

  @ApiProperty({ type: String, example: '1500000' })
  @IsString()
  @Matches(/^[1-9]\d{0,11}$/)
  targetIdr!: string;
}

export class UpsertPaydayPlanDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 31, example: 25 })
  @IsInt()
  @Min(1)
  @Max(31)
  paydayDay!: number;

  @ApiProperty({ type: Boolean, example: true })
  @IsBoolean()
  reminderOptIn!: boolean;

  @ApiPropertyOptional({
    type: String,
    maxLength: 500,
    description: 'Catatan pribadi opsional (dienkripsi AES-256-GCM). Kirim kosong untuk menghapus catatan.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @ApiProperty({ type: () => [PaydayPlanItemInputDto], minItems: 1, maxItems: 15 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => PaydayPlanItemInputDto)
  items!: PaydayPlanItemInputDto[];
}

export class TogglePaydayItemDto {
  @ApiProperty({ type: Boolean })
  @IsBoolean()
  checked!: boolean;
}

export class PaydayPlanItemDto {
  @ApiProperty({ type: String, format: 'uuid' })
  id!: string;

  @ApiProperty({ type: String })
  label!: string;

  @ApiProperty({ type: String, example: '1500000' })
  targetIdr!: string;

  @ApiProperty({ type: 'integer' })
  sortOrder!: number;

  @ApiProperty({ type: Boolean })
  active!: boolean;

  @ApiProperty({ type: Boolean })
  checked!: boolean;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  completedAt!: string | null;
}

export class PaydayOverviewDto {
  @ApiProperty({ type: Boolean })
  hasPlan!: boolean;

  @ApiProperty({ type: String, example: '2026-12' })
  cycleMonth!: string;

  @ApiProperty({ type: String, format: 'date', example: '2026-12-09' })
  localToday!: string;

  @ApiPropertyOptional({ type: 'integer', nullable: true })
  paydayDay!: number | null;

  @ApiPropertyOptional({ type: String, format: 'date', nullable: true })
  effectivePaydayDate!: string | null;

  @ApiProperty({ type: Boolean })
  isPaydayWindow!: boolean;

  @ApiProperty({ type: Boolean })
  reminderOptIn!: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  note!: string | null;

  @ApiProperty({ type: () => [PaydayPlanItemDto] })
  items!: PaydayPlanItemDto[];

  @ApiProperty({ type: 'integer' })
  completedCount!: number;

  @ApiProperty({ type: 'integer' })
  totalActiveCount!: number;

  @ApiProperty({ type: String, example: '1500000' })
  completedTargetIdr!: string;

  @ApiProperty({ type: String, example: '2000000' })
  totalTargetIdr!: string;

  @ApiProperty({ type: String })
  disclaimer!: string;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  updatedAt!: string | null;
}

export class PaydayOverviewEnvelopeDto {
  @ApiProperty({ type: () => PaydayOverviewDto })
  data!: PaydayOverviewDto;
}
