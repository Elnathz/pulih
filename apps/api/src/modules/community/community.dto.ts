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
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ContentStatus,
  PostCategory,
  ReportReasonCode,
  ReportStatus,
} from '../../generated/prisma/enums.js';
import { moderationReasonCodes } from '../moderation/moderation.dto.js';

export const reportTargetTypes = ['POST', 'COMMENT'] as const;
export type ReportTargetType = (typeof reportTargetTypes)[number];

export class CommunityPageQueryDto {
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

export class CommunityFeedQueryDto extends CommunityPageQueryDto {
  @ApiPropertyOptional({ enum: PostCategory })
  @IsOptional()
  @IsEnum(PostCategory)
  category?: PostCategory;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  bookmarkedOnly?: boolean;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'Filter thread Recovery Circle aktif (D-037). Kosongkan untuk feed umum Ruang Cerita.',
  })
  @IsOptional()
  @IsUUID()
  circleId?: string;
}

export class CreatePostDto {
  @ApiProperty({ enum: PostCategory })
  @IsEnum(PostCategory)
  category!: PostCategory;

  @ApiProperty({ type: String, minLength: 1, maxLength: 1000 })
  @IsString()
  @Length(1, 1000)
  body!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description: 'Opsional ID Recovery Circle tempat kiriman dibuat (wajib sudah bergabung, D-037).',
  })
  @IsOptional()
  @IsUUID()
  circleId?: string;
}

export class UpdatePostDto {
  @ApiPropertyOptional({ enum: PostCategory })
  @IsOptional()
  @IsEnum(PostCategory)
  category?: PostCategory;

  @ApiProperty({ type: String, minLength: 1, maxLength: 1000 })
  @IsString()
  @Length(1, 1000)
  body!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  revision!: number;
}

export class CreateCommentDto {
  @ApiProperty({ type: String, minLength: 1, maxLength: 500 })
  @IsString()
  @Length(1, 500)
  body!: string;

  @ApiPropertyOptional({ type: String, format: 'uuid' })
  @IsOptional()
  @IsUUID()
  parentId?: string;
}

export class CreateReportDto {
  @ApiProperty({ enum: [...reportTargetTypes] })
  @IsIn([...reportTargetTypes])
  targetType!: ReportTargetType;

  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  targetId!: string;

  @ApiProperty({ enum: ReportReasonCode })
  @IsEnum(ReportReasonCode)
  reasonCode!: ReportReasonCode;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CommunityStatusDto {
  @ApiProperty()
  writeEnabled!: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  suspendedUntil!: string | null;
}

export class CommunityStatusEnvelopeDto {
  @ApiProperty({ type: CommunityStatusDto })
  data!: CommunityStatusDto;
}

export class CircleSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
}

export class CircleItemDto extends CircleSummaryDto {
  @ApiProperty() description!: string;
  @ApiProperty() rules!: string;
  @ApiProperty({ type: 'integer' }) memberCount!: number;
  @ApiProperty() joined!: boolean;
}

export class CircleEnvelopeDto {
  @ApiProperty({ type: CircleItemDto }) data!: CircleItemDto;
}

export class CircleListEnvelopeDto {
  @ApiProperty({ type: [CircleItemDto] }) data!: CircleItemDto[];
}

export class PostItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) authorId!: string;
  @ApiProperty() authorUsername!: string;
  @ApiPropertyOptional({ type: Number, minimum: 1 }) authorKaryaLevel?: number;
  @ApiProperty({ enum: PostCategory }) category!: PostCategory;
  @ApiPropertyOptional({ type: CircleSummaryDto, nullable: true }) circle?: CircleSummaryDto | null;
  @ApiProperty() body!: string;
  @ApiProperty({ enum: ContentStatus }) status!: ContentStatus;
  @ApiProperty({ type: 'integer' }) revision!: number;
  @ApiProperty({ type: 'integer' }) supportCount!: number;
  @ApiProperty({ type: 'integer' }) commentCount!: number;
  @ApiProperty() supportedByMe!: boolean;
  @ApiProperty() bookmarkedByMe!: boolean;
  @ApiProperty() isOwner!: boolean;
  @ApiProperty({ enum: moderationReasonCodes, nullable: true }) latestModerationReasonCode!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) editedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class CommunityCursorMetaDto {
  @ApiPropertyOptional()
  nextCursor?: string;
}

export class PostEnvelopeDto {
  @ApiProperty({ type: PostItemDto })
  data!: PostItemDto;
}

export class PostListEnvelopeDto {
  @ApiProperty({ type: [PostItemDto] })
  data!: PostItemDto[];

  @ApiPropertyOptional({ type: CommunityCursorMetaDto })
  meta?: CommunityCursorMetaDto;
}

export class CommentItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) postId!: string;
  @ApiProperty({ format: 'uuid' }) authorId!: string;
  @ApiProperty() authorUsername!: string;
  @ApiPropertyOptional({ type: Number, minimum: 1 }) authorKaryaLevel?: number;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) parentId!: string | null;
  @ApiProperty() body!: string;
  @ApiProperty({ enum: ContentStatus }) status!: ContentStatus;
  @ApiProperty() isOwner!: boolean;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) editedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class CommentEnvelopeDto {
  @ApiProperty({ type: CommentItemDto })
  data!: CommentItemDto;
}

export class CommentListEnvelopeDto {
  @ApiProperty({ type: [CommentItemDto] })
  data!: CommentItemDto[];

  @ApiPropertyOptional({ type: CommunityCursorMetaDto })
  meta?: CommunityCursorMetaDto;
}

export class SupportStateDto {
  @ApiProperty({ format: 'uuid' }) postId!: string;
  @ApiProperty() supported!: boolean;
  @ApiProperty({ type: 'integer' }) supportCount!: number;
}

export class SupportStateEnvelopeDto {
  @ApiProperty({ type: SupportStateDto })
  data!: SupportStateDto;
}

export class BookmarkStateDto {
  @ApiProperty({ format: 'uuid' }) postId!: string;
  @ApiProperty() bookmarked!: boolean;
}

export class BookmarkStateEnvelopeDto {
  @ApiProperty({ type: BookmarkStateDto })
  data!: BookmarkStateDto;
}

export class BlockItemDto {
  @ApiProperty({ format: 'uuid' }) blockedUserId!: string;
  @ApiProperty() blockedUsername!: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class BlockListEnvelopeDto {
  @ApiProperty({ type: [BlockItemDto] })
  data!: BlockItemDto[];
}

export class BlockStateDto {
  @ApiProperty({ format: 'uuid' }) blockedUserId!: string;
  @ApiProperty() blocked!: boolean;
}

export class BlockStateEnvelopeDto {
  @ApiProperty({ type: BlockStateDto })
  data!: BlockStateDto;
}

export class ReportResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ReportStatus }) status!: ReportStatus;
  @ApiProperty({ enum: ReportReasonCode }) reasonCode!: ReportReasonCode;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class ReportEnvelopeDto {
  @ApiProperty({ type: ReportResponseDto })
  data!: ReportResponseDto;
}
