import {
  Body, Controller, ForbiddenException, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  ArchiveArticleDto, ArticleRevisionDto, CreateArticleDto, EditorialArticleQuery, PublishArticleDto,
  ReviewArticleDto, UpdateArticleDto,
} from './article.dto.js';
import {
  EditorialArticleEnvelopeDto, EditorialArticlesEnvelopeDto, EditorialArticleWithHistoryEnvelopeDto,
} from './article-response.dto.js';
import { EditorialService, type EditorialActor } from './editorial.service.js';

type EditorRequest = Request & { identity?: RequestIdentity; requestId?: string };

function editorialActor(request: EditorRequest): EditorialActor {
  const profile = request.identity?.profile;
  if (!profile || profile.status !== 'ACTIVE' || !request.requestId) throw new ForbiddenException();
  return { id: profile.id, requestId: request.requestId };
}

@ApiTags('education-admin')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('admin/articles')
export class EditorialController {
  constructor(private readonly editorial: EditorialService) {}

  @Get()
  @ApiOkResponse({ type: EditorialArticlesEnvelopeDto })
  list(@Req() request: EditorRequest, @Query() query: EditorialArticleQuery) {
    editorialActor(request);
    return this.editorial.list(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: EditorialArticleWithHistoryEnvelopeDto })
  detail(@Req() request: EditorRequest, @Param('id', ParseUUIDPipe) id: string) {
    editorialActor(request);
    return this.editorial.detail(id);
  }

  @Post()
  @ApiCreatedResponse({ type: EditorialArticleEnvelopeDto })
  create(@Req() request: EditorRequest, @Body() input: CreateArticleDto) {
    return this.editorial.create(input, editorialActor(request));
  }

  @Patch(':id')
  @ApiOkResponse({ type: EditorialArticleEnvelopeDto })
  update(@Req() request: EditorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateArticleDto) {
    return this.editorial.update(id, input, editorialActor(request));
  }

  @Post(':id/submit-review')
  @HttpCode(200)
  @ApiOkResponse({ type: EditorialArticleEnvelopeDto })
  submit(@Req() request: EditorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ArticleRevisionDto) {
    return this.editorial.submit(id, input.revision, editorialActor(request));
  }

  @Post(':id/review')
  @HttpCode(200)
  @ApiOkResponse({ type: EditorialArticleEnvelopeDto })
  review(@Req() request: EditorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ReviewArticleDto) {
    return this.editorial.review(id, input, editorialActor(request));
  }

  @Post(':id/publish')
  @HttpCode(200)
  @ApiOkResponse({ type: EditorialArticleEnvelopeDto })
  publish(@Req() request: EditorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: PublishArticleDto) {
    return this.editorial.publish(id, input, editorialActor(request));
  }

  @Post(':id/archive')
  @HttpCode(200)
  @ApiOkResponse({ type: EditorialArticleEnvelopeDto })
  archive(@Req() request: EditorRequest, @Param('id', ParseUUIDPipe) id: string, @Body() input: ArchiveArticleDto) {
    return this.editorial.archive(id, input.revision, input.reason, editorialActor(request));
  }
}
