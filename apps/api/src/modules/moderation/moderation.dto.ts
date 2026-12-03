import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ContentStatus,
  ModerationDecision,
  ModerationTargetType,
  PostCategory,
  ReportReasonCode,
  ReportStatus,
  SanctionAction,
} from '../../generated/prisma/enums.js';

export const moderationQueueScopes = ['POST', 'COMMENT', 'REPORT'] as const;
export type ModerationQueueScope = (typeof moderationQueueScopes)[number];

export const moderationAuditEntityTypes = [
  'post',
  'comment',
  'content_report',
  'sanction',
  'feature_flag',
] as const;
export type ModerationAuditEntityType =
  (typeof moderationAuditEntityTypes)[number];

const reasonCodePattern = /^[A-Z][A-Z0-9_]{2,63}$/;

export class ModerationPageQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,2}$/.test(value) ? Number(value) : value,
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;
}

export class ModerationQueueQueryDto extends ModerationPageQueryDto {
  @ApiPropertyOptional({ enum: moderationQueueScopes, default: 'POST' })
  @IsOptional()
  @IsIn(moderationQueueScopes)
  scope: ModerationQueueScope = 'POST';

  @ApiPropertyOptional({
    enum: [...Object.values(ContentStatus), ...Object.values(ReportStatus)],
  })
  @IsOptional()
  @IsIn([...Object.values(ContentStatus), ...Object.values(ReportStatus)])
  status?: ContentStatus | ReportStatus;
}

export class ModerationDecisionDto {
  @ApiProperty({ enum: ModerationTargetType })
  @IsEnum(ModerationTargetType)
  targetType!: ModerationTargetType;

  @ApiProperty({ enum: ModerationDecision })
  @IsEnum(ModerationDecision)
  decision!: ModerationDecision;

  @ApiProperty({
    type: String,
    example: 'APPROVED_SAFE',
    pattern: '^[A-Z][A-Z0-9_]{2,63}$',
  })
  @IsString()
  @Matches(reasonCodePattern)
  reasonCode!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  reportId?: string;
}

export class DismissReportDto {
  @ApiProperty({
    type: String,
    example: 'NO_VIOLATION',
    pattern: '^[A-Z][A-Z0-9_]{2,63}$',
  })
  @IsString()
  @Matches(reasonCodePattern)
  reasonCode!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class SanctionsQueryDto extends ModerationPageQueryDto {
  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  activeOnly?: boolean;
}

export class CreateSanctionDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ enum: SanctionAction })
  @IsEnum(SanctionAction)
  action!: SanctionAction;

  @ApiProperty({
    type: String,
    example: 'PROMO_GAMBLING',
    pattern: '^[A-Z][A-Z0-9_]{2,63}$',
  })
  @IsString()
  @Matches(reasonCodePattern)
  reasonCode!: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 720,
    description: 'Wajib diisi untuk action SUSPEND (1 sampai 720 jam / maks 30 hari).',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(720)
  durationHours?: number;
}

export class RevokeSanctionDto {
  @ApiProperty({
    type: String,
    example: 'APPEAL_ACCEPTED',
    pattern: '^[A-Z][A-Z0-9_]{2,63}$',
  })
  @IsString()
  @Matches(reasonCodePattern)
  reasonCode!: string;
}

export class UpdateCommunityWriteFlagDto {
  @ApiProperty({ type: Boolean })
  @IsBoolean()
  enabled!: boolean;

  @ApiProperty({
    type: String,
    example: 'MODERATOR_ON_DUTY',
    pattern: '^[A-Z][A-Z0-9_]{2,63}$',
  })
  @IsString()
  @Matches(reasonCodePattern)
  reasonCode!: string;
}

export class ModerationAuditQueryDto extends ModerationPageQueryDto {
  @ApiPropertyOptional({ enum: moderationAuditEntityTypes })
  @IsOptional()
  @IsIn(moderationAuditEntityTypes)
  entityType?: ModerationAuditEntityType;
}

export class ModerationCursorMetaDto {
  @ApiPropertyOptional()
  nextCursor?: string;
}

export class ModerationQueueItemDto {
  @ApiProperty({ enum: moderationQueueScopes }) scope!: ModerationQueueScope;
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() status!: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true }) postId?: string | null;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) commentId?: string | null;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) parentId?: string | null;
  @ApiPropertyOptional({ enum: PostCategory, nullable: true }) category?: PostCategory | null;
  @ApiPropertyOptional({ type: String, nullable: true }) body?: string | null;
  @ApiPropertyOptional({ type: 'integer', nullable: true }) revision?: number | null;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) authorId?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) authorUsername?: string | null;

  @ApiPropertyOptional({ enum: ReportReasonCode, nullable: true }) reasonCode?: ReportReasonCode | null;
  @ApiPropertyOptional({ type: String, nullable: true }) reporterNote?: string | null;
  @ApiPropertyOptional({ enum: ModerationTargetType, nullable: true }) targetType?: ModerationTargetType | null;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) targetId?: string | null;
  @ApiPropertyOptional({ enum: ContentStatus, nullable: true }) targetStatus?: ContentStatus | null;
  @ApiPropertyOptional({ type: String, nullable: true }) targetBody?: string | null;
  @ApiPropertyOptional({ format: 'uuid', nullable: true }) targetAuthorId?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) targetAuthorUsername?: string | null;
}

export class ModerationQueueEnvelopeDto {
  @ApiProperty({ type: [ModerationQueueItemDto] }) data!: ModerationQueueItemDto[];
  @ApiPropertyOptional({ type: ModerationCursorMetaDto }) meta?: ModerationCursorMetaDto;
}

export class ModerationDecisionResultDto {
  @ApiProperty({ format: 'uuid' }) actionId!: string;
  @ApiProperty({ enum: ModerationTargetType }) targetType!: ModerationTargetType;
  @ApiProperty({ format: 'uuid' }) targetId!: string;
  @ApiProperty({ enum: ModerationDecision }) decision!: ModerationDecision;
  @ApiProperty({ enum: ContentStatus }) previousStatus!: ContentStatus;
  @ApiProperty({ enum: ContentStatus }) newStatus!: ContentStatus;
  @ApiProperty() reasonCode!: string;
  @ApiProperty({ type: 'integer' }) resolvedReportsCount!: number;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class ModerationDecisionEnvelopeDto {
  @ApiProperty({ type: ModerationDecisionResultDto }) data!: ModerationDecisionResultDto;
}

export class ReportDismissResultDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ReportStatus }) status!: ReportStatus;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class ReportDismissEnvelopeDto {
  @ApiProperty({ type: ReportDismissResultDto }) data!: ReportDismissResultDto;
}

export class SanctionItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() username!: string;
  @ApiProperty({ enum: SanctionAction }) action!: SanctionAction;
  @ApiProperty() reasonCode!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) issuedBy!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) revokedBy!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) startsAt!: string;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) endsAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) revokedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class SanctionEnvelopeDto {
  @ApiProperty({ type: SanctionItemDto }) data!: SanctionItemDto;
}

export class SanctionListEnvelopeDto {
  @ApiProperty({ type: [SanctionItemDto] }) data!: SanctionItemDto[];
  @ApiPropertyOptional({ type: ModerationCursorMetaDto }) meta?: ModerationCursorMetaDto;
}

export class CommunityWriteFlagDto {
  @ApiProperty() key!: string;
  @ApiProperty() environment!: string;
  @ApiProperty() enabled!: boolean;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class CommunityWriteFlagEnvelopeDto {
  @ApiProperty({ type: CommunityWriteFlagDto }) data!: CommunityWriteFlagDto;
}

export class ModerationAuditItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) actorId!: string | null;
  @ApiProperty() action!: string;
  @ApiProperty() entityType!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) entityId!: string | null;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
  @ApiProperty({ type: Object }) metadata!: Record<string, unknown>;
  @ApiProperty({ type: String, format: 'date-time' }) occurredAt!: string;
}

export class ModerationAuditListEnvelopeDto {
  @ApiProperty({ type: [ModerationAuditItemDto] }) data!: ModerationAuditItemDto[];
  @ApiPropertyOptional({ type: ModerationCursorMetaDto }) meta?: ModerationCursorMetaDto;
}
