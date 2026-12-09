import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  GamblingReportDetailEnvelopeDto,
  ModerationGamblingReportListEnvelopeDto,
  ModerationReportsQueryDto,
  TransitionGamblingReportDto,
} from './reporting.dto.js';
import { ReportingService, type ReportingActor } from './reporting.service.js';

type ModerationReportRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function requireModerator(request: ModerationReportRequest): ReportingActor {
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

@ApiTags('reporting-moderation')
@ApiBearerAuth()
@Roles('MODERATOR', 'ADMIN')
@Controller('moderation/gambling-reports')
export class ModerationReportingController {
  constructor(private readonly reporting: ReportingService) {}

  @Get()
  @ApiOkResponse({ type: ModerationGamblingReportListEnvelopeDto })
  listQueue(
    @Query() query: ModerationReportsQueryDto,
    @Req() request: ModerationReportRequest,
  ): Promise<ModerationGamblingReportListEnvelopeDto> {
    return this.reporting.listModerationReports(query, requireModerator(request));
  }

  @Post(':id/transition')
  @HttpCode(200)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiOkResponse({ type: GamblingReportDetailEnvelopeDto })
  async transition(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: TransitionGamblingReportDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ModerationReportRequest,
  ): Promise<GamblingReportDetailEnvelopeDto> {
    return {
      data: await this.reporting.transitionReport(
        id,
        body,
        requireModerator(request),
        requireIdempotencyKey(key),
      ),
    };
  }
}
