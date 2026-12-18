import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  BlockListEnvelopeDto,
  BlockStateEnvelopeDto,
  BookmarkStateEnvelopeDto,
  CircleEnvelopeDto,
  CircleListEnvelopeDto,
  CommentEnvelopeDto,
  CommentListEnvelopeDto,
  CommunityFeedQueryDto,
  CommunityPageQueryDto,
  CommunityStatusEnvelopeDto,
  CreateCommentDto,
  CreatePostDto,
  CreateReportDto,
  PostEnvelopeDto,
  PostListEnvelopeDto,
  ReportEnvelopeDto,
  SupportStateEnvelopeDto,
  UpdatePostDto,
} from './community.dto.js';
import { CommunityService, type CommunityActor } from './community.service.js';

type CommunityRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: CommunityRequest): CommunityActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    authUserId: request.identity.authUserId,
    requestId: request.requestId,
  };
}

function requireIdempotencyKey(key: string | undefined): string {
  if (!key || !isUUID(key)) throw new BadRequestException();
  return key.toLowerCase();
}

@ApiTags('community')
@ApiBearerAuth()
@Roles('USER')
@Controller('community')
export class CommunityController {
  constructor(private readonly community: CommunityService) {}

  @Get('status')
  @ApiOkResponse({ type: CommunityStatusEnvelopeDto })
  async status(
    @Req() request: CommunityRequest,
  ): Promise<CommunityStatusEnvelopeDto> {
    return { data: await this.community.getStatus(actorOf(request).profileId) };
  }

  @Get('circles')
  @ApiOkResponse({ type: CircleListEnvelopeDto })
  async listCircles(
    @Req() request: CommunityRequest,
  ): Promise<CircleListEnvelopeDto> {
    return {
      data: await this.community.listCircles(actorOf(request).profileId),
    };
  }

  @Post('circles/:id/join')
  @HttpCode(200)
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: CircleEnvelopeDto })
  async joinCircle(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) circleId: string,
  ): Promise<CircleEnvelopeDto> {
    return {
      data: await this.community.setCircleMembership(
        circleId,
        true,
        actorOf(request),
      ),
    };
  }

  @Delete('circles/:id/join')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: CircleEnvelopeDto })
  async leaveCircle(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) circleId: string,
  ): Promise<CircleEnvelopeDto> {
    return {
      data: await this.community.setCircleMembership(
        circleId,
        false,
        actorOf(request),
      ),
    };
  }

  @Get('posts')
  @ApiOkResponse({ type: PostListEnvelopeDto })
  async listPosts(
    @Req() request: CommunityRequest,
    @Query() query: CommunityFeedQueryDto,
  ): Promise<PostListEnvelopeDto> {
    return this.community.listFeed(actorOf(request).profileId, query);
  }

  @Get('posts/mine')
  @ApiOkResponse({ type: PostListEnvelopeDto })
  async listMyPosts(
    @Req() request: CommunityRequest,
    @Query() query: CommunityPageQueryDto,
  ): Promise<PostListEnvelopeDto> {
    return this.community.listMine(actorOf(request).profileId, query);
  }

  @Get('posts/:id')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: PostEnvelopeDto })
  async getPost(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
  ): Promise<PostEnvelopeDto> {
    return {
      data: await this.community.getPost(actorOf(request).profileId, postId),
    };
  }

  @Post('posts')
  @HttpCode(200)
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: PostEnvelopeDto })
  async createPost(
    @Req() request: CommunityRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreatePostDto,
  ): Promise<PostEnvelopeDto> {
    return {
      data: await this.community.createPost(
        input,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }

  @Patch('posts/:id')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: PostEnvelopeDto })
  async updatePost(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
    @Body() input: UpdatePostDto,
  ): Promise<PostEnvelopeDto> {
    return {
      data: await this.community.updatePost(postId, input, actorOf(request)),
    };
  }

  @Delete('posts/:id')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: PostEnvelopeDto })
  async deletePost(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
  ): Promise<PostEnvelopeDto> {
    return {
      data: await this.community.deletePost(postId, actorOf(request)),
    };
  }

  @Get('posts/:id/comments')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: CommentListEnvelopeDto })
  async listComments(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
    @Query() query: CommunityPageQueryDto,
  ): Promise<CommentListEnvelopeDto> {
    return this.community.listComments(actorOf(request).profileId, postId, query);
  }

  @Post('posts/:id/comments')
  @HttpCode(200)
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: CommentEnvelopeDto })
  async createComment(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreateCommentDto,
  ): Promise<CommentEnvelopeDto> {
    return {
      data: await this.community.createComment(
        postId,
        input,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }

  @Put('posts/:id/support')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: SupportStateEnvelopeDto })
  async addSupport(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
  ): Promise<SupportStateEnvelopeDto> {
    return {
      data: await this.community.setSupport(
        actorOf(request).profileId,
        postId,
        true,
      ),
    };
  }

  @Delete('posts/:id/support')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: SupportStateEnvelopeDto })
  async removeSupport(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
  ): Promise<SupportStateEnvelopeDto> {
    return {
      data: await this.community.setSupport(
        actorOf(request).profileId,
        postId,
        false,
      ),
    };
  }

  @Put('posts/:id/bookmark')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: BookmarkStateEnvelopeDto })
  async addBookmark(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
  ): Promise<BookmarkStateEnvelopeDto> {
    return {
      data: await this.community.setBookmark(
        actorOf(request).profileId,
        postId,
        true,
      ),
    };
  }

  @Delete('posts/:id/bookmark')
  @ApiParam({ name: 'id', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: BookmarkStateEnvelopeDto })
  async removeBookmark(
    @Req() request: CommunityRequest,
    @Param('id', ParseUUIDPipe) postId: string,
  ): Promise<BookmarkStateEnvelopeDto> {
    return {
      data: await this.community.setBookmark(
        actorOf(request).profileId,
        postId,
        false,
      ),
    };
  }

  @Get('blocks')
  @ApiOkResponse({ type: BlockListEnvelopeDto })
  async listBlocks(
    @Req() request: CommunityRequest,
  ): Promise<BlockListEnvelopeDto> {
    return { data: await this.community.listBlocks(actorOf(request).profileId) };
  }

  @Put('blocks/:userId')
  @ApiParam({ name: 'userId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: BlockStateEnvelopeDto })
  async blockUser(
    @Req() request: CommunityRequest,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
  ): Promise<BlockStateEnvelopeDto> {
    return {
      data: await this.community.setBlock(targetUserId, true, actorOf(request)),
    };
  }

  @Delete('blocks/:userId')
  @ApiParam({ name: 'userId', schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: BlockStateEnvelopeDto })
  async unblockUser(
    @Req() request: CommunityRequest,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
  ): Promise<BlockStateEnvelopeDto> {
    return {
      data: await this.community.setBlock(targetUserId, false, actorOf(request)),
    };
  }

  @Post('reports')
  @HttpCode(200)
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: ReportEnvelopeDto })
  async createReport(
    @Req() request: CommunityRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreateReportDto,
  ): Promise<ReportEnvelopeDto> {
    return {
      data: await this.community.createReport(
        input,
        actorOf(request),
        requireIdempotencyKey(key),
      ),
    };
  }
}
