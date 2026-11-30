import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const interventionTriggers = [
  'MONEY_STRESS',
  'STRESS',
  'BOREDOM',
  'PEER_INVITATION',
  'OTHER',
] as const;

export type InterventionTrigger = (typeof interventionTriggers)[number];

export class InterventionTemplatesQueryDto {
  @ApiPropertyOptional({ enum: [...interventionTriggers] })
  @IsOptional()
  @IsEnum(interventionTriggers)
  trigger?: InterventionTrigger;

  @ApiPropertyOptional({ minimum: 0, maximum: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10)
  urgeLevel?: number;
}

export class CreateInterventionSessionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  templateId!: string;

  @ApiProperty({ enum: [...interventionTriggers] })
  @IsEnum(interventionTriggers)
  triggerCode!: InterventionTrigger;

  @ApiPropertyOptional({ minimum: 0, maximum: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  beforeLevel?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  afterLevel?: number;

  @ApiProperty({ type: [String], maxItems: 10 })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  chosenActions!: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  skippedSteps?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  readyForKarya?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}

export class InterventionSessionsQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;
}

export class InterventionStepDto {
  @ApiProperty() stepId!: string;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty() optional!: boolean;
}

export class InterventionSupportOptionDto {
  @ApiProperty() code!: string;
  @ApiProperty() label!: string;
  @ApiProperty() route!: string;
}

export class CrisisReferralDto {
  @ApiProperty() title!: string;
  @ApiProperty() guidance!: string;
  @ApiProperty() helpRoute!: string;
  @ApiProperty() officialChannelLabel!: string;
  @ApiProperty() officialChannelUrl!: string;
  @ApiProperty() emphasized!: boolean;
}

export class InterventionTemplateDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: [...interventionTriggers] })
  triggerCode!: InterventionTrigger;
  @ApiProperty() version!: number;
  @ApiProperty() title!: string;
  @ApiProperty({ type: [InterventionStepDto] }) steps!: InterventionStepDto[];
  @ApiProperty({ type: [InterventionSupportOptionDto] })
  supportOptions!: InterventionSupportOptionDto[];
  @ApiProperty() highDistressThreshold!: number;
  @ApiProperty() highDistress!: boolean;
  @ApiProperty() showKaryaOption!: boolean;
  @ApiProperty({ enum: ['NON_CLINICAL_SELF_HELP'] })
  guidanceScope!: 'NON_CLINICAL_SELF_HELP';
  @ApiProperty() clinicalReviewed!: boolean;
  @ApiProperty({ type: String, nullable: true, format: 'date-time' })
  reviewedAt!: string | null;
  @ApiProperty({ format: 'uri' }) sourceUrl!: string;
  @ApiProperty() disclaimer!: string;
  @ApiProperty({ type: CrisisReferralDto }) crisisReferral!: CrisisReferralDto;
}

export class InterventionTemplatesEnvelopeDto {
  @ApiProperty({ type: [InterventionTemplateDto] })
  data!: InterventionTemplateDto[];
}

export class InterventionSessionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) templateId!: string;
  @ApiProperty({ enum: [...interventionTriggers] })
  triggerCode!: InterventionTrigger;
  @ApiProperty({ type: Number, nullable: true }) beforeLevel!: number | null;
  @ApiProperty({ type: Number, nullable: true }) afterLevel!: number | null;
  @ApiProperty({ type: [String] }) chosenActions!: string[];
  @ApiProperty() skippedSteps!: boolean;
  @ApiProperty() readyForKarya!: boolean;
  @ApiProperty() showKaryaOption!: boolean;
  @ApiProperty() highDistress!: boolean;
  @ApiProperty({ type: String, nullable: true, format: 'date-time' })
  completedAt!: string | null;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: CrisisReferralDto }) crisisReferral!: CrisisReferralDto;
}

export class InterventionSessionEnvelopeDto {
  @ApiProperty({ type: InterventionSessionDto })
  data!: InterventionSessionDto;
}

export class InterventionSessionsMetaDto {
  @ApiPropertyOptional() nextCursor?: string;
}

export class InterventionSessionsListEnvelopeDto {
  @ApiProperty({ type: [InterventionSessionDto] })
  data!: InterventionSessionDto[];
  @ApiPropertyOptional({ type: InterventionSessionsMetaDto })
  meta?: InterventionSessionsMetaDto;
}
