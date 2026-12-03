import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  CommunityWriteFlagEnvelopeDto,
  CreateSanctionDto,
  DismissReportDto,
  ModerationAuditListEnvelopeDto,
  ModerationAuditQueryDto,
  ModerationDecisionDto,
  ModerationDecisionEnvelopeDto,
  ModerationQueueEnvelopeDto,
  ModerationQueueQueryDto,
  ReportDismissEnvelopeDto,
  RevokeSanctionDto,
  SanctionEnvelopeDto,
  SanctionListEnvelopeDto,
  SanctionsQueryDto,
  UpdateCommunityWriteFlagDto,
} from './moderation.dto.js';
import { ModerationService, type ModerationActor } from './moderation.service.js';

type ModerationRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: ModerationRequest): ModerationActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    roles: request.identity.profile.roles,
    requestId: request.requestId,
  };
}

function requireIdempotencyKey(value: string | undefined): string {
  if (!value || !isUUID(value)) {
    throw new BadRequestException();
  }
  return value.toLowerCase();
}

@ApiTags('moderation')
@ApiBearerAuth()
@Roles('MODERATOR', 'ADMIN')
@Controller('moderation')
export class ModerationController {
  constructor(private readonly moderation: ModerationService) {}

  @Get('queue')
  @ApiOkResponse({ type: ModerationQueueEnvelopeDto })
  queue(@Query() query: ModerationQueueQueryDto) {
    return this.moderation.listQueue(query);
  }

  @Post('cases/:targetId/decision')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: ModerationDecisionEnvelopeDto })
  async decideCase(
    @Param('targetId', ParseUUIDPipe) targetId: string,
    @Body() body: ModerationDecisionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ModerationRequest,
  ): Promise<ModerationDecisionEnvelopeDto> {
    const data = await this.moderation.decideCase(
      targetId,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('reports/:id/dismiss')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: ReportDismissEnvelopeDto })
  async dismissReport(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: DismissReportDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ModerationRequest,
  ): Promise<ReportDismissEnvelopeDto> {
    const data = await this.moderation.dismissReport(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('sanctions')
  @ApiOkResponse({ type: SanctionListEnvelopeDto })
  listSanctions(@Query() query: SanctionsQueryDto) {
    return this.moderation.listSanctions(query);
  }

  @Post('sanctions')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: SanctionEnvelopeDto })
  async createSanction(
    @Body() body: CreateSanctionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ModerationRequest,
  ): Promise<SanctionEnvelopeDto> {
    const data = await this.moderation.createSanction(
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('sanctions/:id/revoke')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: SanctionEnvelopeDto })
  async revokeSanction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: RevokeSanctionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ModerationRequest,
  ): Promise<SanctionEnvelopeDto> {
    const data = await this.moderation.revokeSanction(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('feature-flags/community-write')
  @ApiOkResponse({ type: CommunityWriteFlagEnvelopeDto })
  async getCommunityWriteFlag(): Promise<CommunityWriteFlagEnvelopeDto> {
    return { data: await this.moderation.getCommunityWriteFlag() };
  }

  @Put('feature-flags/community-write')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiOkResponse({ type: CommunityWriteFlagEnvelopeDto })
  async updateCommunityWriteFlag(
    @Body() body: UpdateCommunityWriteFlagDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ModerationRequest,
  ): Promise<CommunityWriteFlagEnvelopeDto> {
    const data = await this.moderation.updateCommunityWriteFlag(
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('audit-logs')
  @ApiOkResponse({ type: ModerationAuditListEnvelopeDto })
  listAuditLogs(@Query() query: ModerationAuditQueryDto) {
    return this.moderation.listAuditLogs(query);
  }
}
