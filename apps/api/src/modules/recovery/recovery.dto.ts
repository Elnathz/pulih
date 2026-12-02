import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CheckinTrigger,
  GamblingStatus,
} from '../../generated/prisma/enums.js';
import { datePattern } from './recovery-date.js';

export class CheckinRangeDto {
  @ApiProperty({ type: String, format: 'date' })
  @Matches(datePattern)
  from!: string;

  @ApiProperty({ type: String, format: 'date' })
  @Matches(datePattern)
  to!: string;
}

export class PutCheckinDto {
  @ApiProperty({ enum: GamblingStatus })
  @IsEnum(GamblingStatus)
  gamblingStatus!: GamblingStatus;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 10,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  urgeLevel?: number | null;

  @ApiPropertyOptional({
    enum: CheckinTrigger,
    isArray: true,
    maxItems: 5,
    nullable: true,
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(5)
  @IsEnum(CheckinTrigger, { each: true })
  triggers?: CheckinTrigger[] | null;

  @ApiPropertyOptional({ type: String, maxLength: 1000, nullable: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(1000)
  note?: string | null;

  @ApiProperty({ type: 'integer', minimum: 0, maximum: 2147483647 })
  @IsInt()
  @Min(0)
  @Max(2147483647)
  revision!: number;
}

export class EarnedMilestoneDto {
  @ApiProperty() code!: string;
  @ApiProperty({ type: 'integer' }) threshold!: number;
  @ApiProperty() label!: string;
  @ApiProperty({ type: String, format: 'date-time' }) unlockedAt!: string;
}

export class RecoverySummaryDto {
  @ApiProperty({ type: String, format: 'date' }) localToday!: string;
  @ApiProperty({ type: String, format: 'date' }) asOfDate!: string;
  @ApiProperty() todayProvisional!: boolean;
  @ApiProperty({ type: 'integer' }) checkinStreak!: number;
  @ApiProperty({ type: 'integer' }) confirmedNoStreak!: number;
  @ApiProperty({ type: 'integer' }) totalCheckins!: number;
  @ApiProperty({ type: 'integer' }) confirmedNoDays!: number;
  @ApiProperty({ type: 'integer' }) skippedDays!: number;
  @ApiProperty({ type: 'integer' }) emptyDays!: number;
  @ApiProperty({ type: [EarnedMilestoneDto] }) milestones!: EarnedMilestoneDto[];
}

export class CheckinEntryDto {
  @ApiProperty({ type: String, format: 'date' }) localDate!: string;
  @ApiProperty() timezoneAtEntry!: string;
  @ApiProperty({ enum: GamblingStatus }) gamblingStatus!: GamblingStatus;
  @ApiProperty({ type: 'integer', nullable: true }) urgeLevel!: number | null;
  @ApiProperty({ enum: CheckinTrigger, isArray: true })
  triggers!: CheckinTrigger[];
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty({ type: 'integer' }) revision!: number;
}

class CheckinSaveDto extends RecoverySummaryDto {
  @ApiProperty({ type: String, format: 'date' }) localDate!: string;
  @ApiProperty({ type: 'integer' }) revision!: number;
}

export class RecoverySummaryEnvelopeDto {
  @ApiProperty({ type: RecoverySummaryDto }) data!: RecoverySummaryDto;
}

export class CheckinListEnvelopeDto {
  @ApiProperty({ type: [CheckinEntryDto] }) data!: CheckinEntryDto[];
}

export class CheckinSaveEnvelopeDto {
  @ApiProperty({ type: CheckinSaveDto }) data!: CheckinSaveDto;
}
