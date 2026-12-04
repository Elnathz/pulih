import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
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
  TransactionDirection,
  TransactionSourceType,
} from '../../generated/prisma/enums.js';
import { datePattern } from '../recovery/recovery-date.js';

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
