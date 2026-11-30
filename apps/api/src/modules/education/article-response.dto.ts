import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArticleKind, ArticleStatus } from '../../generated/prisma/enums.js';
import { ArticleSourceDto } from './article.dto.js';

export class ArticleCategoryDto {
  @ApiProperty() slug!: string;
  @ApiProperty() name!: string;
}

class ArticleSummaryDto {
  @ApiProperty() slug!: string;
  @ApiProperty() title!: string;
  @ApiProperty() summary!: string;
  @ApiProperty({ enum: ArticleKind }) kind!: ArticleKind;
  @ApiProperty({ type: ArticleCategoryDto }) category!: ArticleCategoryDto;
}

class PublicArticleSummaryDto extends ArticleSummaryDto {
  @ApiProperty({ type: String, format: 'date-time' }) publishedAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) reviewedAt!: string;
  @ApiProperty() editorialCredit!: string;
}

class PublicArticleDto extends PublicArticleSummaryDto {
  @ApiProperty() body!: string;
  @ApiProperty({ type: [ArticleSourceDto] }) sources!: ArticleSourceDto[];
}

class EditorialArticleSummaryDto extends ArticleSummaryDto {
  @ApiProperty({ type: String, format: 'uuid' }) id!: string;
  @ApiProperty({ enum: ArticleStatus }) status!: ArticleStatus;
  @ApiProperty() revision!: number;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

class EditorialArticleDto extends EditorialArticleSummaryDto {
  @ApiProperty({ type: String, format: 'uuid' }) categoryId!: string;
  @ApiProperty({ type: String, format: 'uuid' }) authorId!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) editorialReviewerId!: string | null;
  @ApiProperty() body!: string;
  @ApiProperty({ type: [ArticleSourceDto] }) sources!: ArticleSourceDto[];
  @ApiProperty() requiresClinicalReview!: boolean;
  @ApiProperty({ type: String, nullable: true }) reviewReason!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) reviewedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) publishedAt!: string | null;
}

class ArticlePageMetaDto {
  @ApiPropertyOptional({ type: String }) nextCursor?: string;
}

export class PublicArticlesEnvelopeDto {
  @ApiProperty({ type: [PublicArticleSummaryDto] }) data!: PublicArticleSummaryDto[];
  @ApiProperty({ type: ArticlePageMetaDto }) meta!: ArticlePageMetaDto;
}

export class PublicArticleEnvelopeDto {
  @ApiProperty({ type: PublicArticleDto }) data!: PublicArticleDto;
}

export class ArticleCategoriesEnvelopeDto {
  @ApiProperty({ type: [ArticleCategoryDto] }) data!: ArticleCategoryDto[];
}

export class EditorialArticlesEnvelopeDto {
  @ApiProperty({ type: [EditorialArticleSummaryDto] }) data!: EditorialArticleSummaryDto[];
  @ApiProperty({ type: ArticlePageMetaDto }) meta!: ArticlePageMetaDto;
}

export class EditorialArticleEnvelopeDto {
  @ApiProperty({ type: EditorialArticleDto }) data!: EditorialArticleDto;
}

class ArticleDecisionReasonDto {
  @ApiProperty({ type: 'integer' }) revision!: number;
  @ApiProperty() reason!: string;
}

class EditorialArticleWithHistoryDto extends EditorialArticleDto {
  @ApiProperty({ type: [ArticleDecisionReasonDto] }) decisionReasons!: ArticleDecisionReasonDto[];
}

export class EditorialArticleWithHistoryEnvelopeDto {
  @ApiProperty({ type: EditorialArticleWithHistoryDto }) data!: EditorialArticleWithHistoryDto;
}
