import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, Equals, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString,
  IsUrl, Length, Matches, Max, MaxLength, Min, NotContains, ValidateNested,
} from 'class-validator';
import { ArticleKind, ArticleStatus } from '../../generated/prisma/enums.js';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const trim = () => Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value);
const reviewDecisions = [ArticleStatus.REVISION_REQUIRED, ArticleStatus.REJECTED] as const;

export class ArticlePageQuery {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 50, default: 20 })
  @IsOptional() @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,2}$/.test(value) ? Number(value) : value)
  @IsInt() @Min(1) @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ type: String, maxLength: 128 })
  @IsOptional() @IsString() @Length(1, 128) @Matches(/^[A-Za-z0-9_-]+$/)
  cursor?: string;
}

export class PublicArticleQuery extends ArticlePageQuery {
  @ApiPropertyOptional({ type: String, maxLength: 64 })
  @IsOptional() @IsString() @MaxLength(64) @Matches(slugPattern)
  category?: string;

  @ApiPropertyOptional({ type: String, maxLength: 80 })
  @IsOptional() @trim() @IsString() @Length(1, 80) @NotContains('\u0000')
  search?: string;
}

export class EditorialArticleQuery extends ArticlePageQuery {
  @ApiPropertyOptional({ enum: ArticleStatus })
  @IsOptional() @IsIn(Object.values(ArticleStatus))
  status?: ArticleStatus;
}

export class ArticleSlugDto {
  @ApiProperty({ type: String, maxLength: 120 })
  @IsString() @MaxLength(120) @Matches(slugPattern)
  slug!: string;
}

export class ArticleSourceDto {
  @ApiProperty({ type: String, maxLength: 160 })
  @trim() @IsString() @Length(1, 160)
  title!: string;

  @ApiProperty({ type: String, maxLength: 120 })
  @trim() @IsString() @Length(1, 120)
  publisher!: string;

  @ApiProperty({ type: String, format: 'uri', maxLength: 2048 })
  @trim() @IsString() @MaxLength(2048)
  @IsUrl({ protocols: ['https'], require_protocol: true, disallow_auth: true })
  url!: string;
}

export class CreateArticleDto extends ArticleSlugDto {
  @ApiProperty({ enum: ArticleKind })
  @IsIn(Object.values(ArticleKind))
  kind!: ArticleKind;

  @ApiProperty({ type: String, maxLength: 64 })
  @IsString() @MaxLength(64) @Matches(slugPattern)
  category!: string;

  @ApiProperty({ type: String, maxLength: 160 })
  @trim() @IsString() @Length(1, 160)
  title!: string;

  @ApiProperty({ type: String, maxLength: 400 })
  @trim() @IsString() @Length(1, 400)
  summary!: string;

  @ApiProperty({ type: String, maxLength: 20000 })
  @trim() @IsString() @Length(1, 20000)
  body!: string;

  @ApiProperty({ type: [ArticleSourceDto], maxItems: 12 })
  @IsArray() @ArrayMaxSize(12) @ValidateNested({ each: true }) @Type(() => ArticleSourceDto)
  sources!: ArticleSourceDto[];

  @ApiProperty({ type: Boolean })
  @IsBoolean()
  requiresClinicalReview!: boolean;
}

export class ArticleRevisionDto {
  @ApiProperty({ type: Number, minimum: 1, maximum: 2147483647 })
  @IsInt() @Min(1) @Max(2147483647)
  revision!: number;
}

export class UpdateArticleDto extends PartialType(CreateArticleDto, { skipNullProperties: false }) {
  @ApiProperty({ type: Number, minimum: 1, maximum: 2147483647 })
  @IsInt() @Min(1) @Max(2147483647)
  revision!: number;
}

export class ArchiveArticleDto extends ArticleRevisionDto {
  @ApiProperty({ type: String, maxLength: 300 })
  @trim() @IsString() @Length(1, 300) @NotContains('\u0000')
  reason!: string;
}

export class ReviewArticleDto extends ArchiveArticleDto {
  @ApiProperty({ enum: [...reviewDecisions] })
  @IsIn(reviewDecisions)
  decision!: typeof reviewDecisions[number];
}

export class PublishArticleDto extends ArticleRevisionDto {
  @ApiProperty({ type: Boolean, enum: [true] })
  @Equals(true)
  confirmNoClinicalGuidance!: true;
}
