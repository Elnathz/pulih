import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/auth.decorators.js';
import { ArticleSlugDto, PublicArticleQuery } from './article.dto.js';
import { ArticleCategoriesEnvelopeDto, PublicArticleEnvelopeDto, PublicArticlesEnvelopeDto } from './article-response.dto.js';
import { EducationService } from './education.service.js';

@ApiTags('education')
@Public()
@Controller('education')
export class EducationController {
  constructor(private readonly education: EducationService) {}

  @Get('categories')
  @ApiOkResponse({ type: ArticleCategoriesEnvelopeDto })
  categories() {
    return this.education.categories();
  }

  @Get('articles')
  @ApiOkResponse({ type: PublicArticlesEnvelopeDto })
  list(@Query() query: PublicArticleQuery) {
    return this.education.list(query);
  }

  @Get('articles/:slug')
  @ApiOkResponse({ type: PublicArticleEnvelopeDto })
  detail(@Param() params: ArticleSlugDto) {
    return this.education.detail(params.slug);
  }
}
