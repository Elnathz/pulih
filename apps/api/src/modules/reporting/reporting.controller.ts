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
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiSecurity,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { OptionalAuth, Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  CreateGamblingReportDto,
  CreateGamblingReportEnvelopeDto,
  GamblingReportDetailEnvelopeDto,
  GamblingReportSummaryListEnvelopeDto,
  ListReportsQueryDto,
  ReportSignedDownloadEnvelopeDto,
  ReportSignedUploadEnvelopeDto,
  SignReportEvidenceUploadDto,
} from './reporting.dto.js';
import { ReportingService, type ReportingActor } from './reporting.service.js';

type ReportingRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function requireActor(request: ReportingRequest): ReportingActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    roles: request.identity.profile.roles,
    requestId: request.requestId,
  };
}

function optionalActor(request: ReportingRequest): ReportingActor | null {
  if (!request.identity?.profile || !request.requestId) {
    return null;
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

function extractClientIp(request: ReportingRequest): string {
  const forwarded = request.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    const hops = forwarded
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (hops.length > 0) {
      return hops[hops.length - 1];
    }
  }
  return request.ip || request.socket?.remoteAddress || 'unknown';
}

@ApiTags('reporting')
@Controller('reports')
export class ReportingController {
  constructor(private readonly reporting: ReportingService) {}

  @Post('upload-sign')
  @ApiBearerAuth()
  @Roles('USER')
  @ApiCreatedResponse({ type: ReportSignedUploadEnvelopeDto })
  async signUpload(
    @Body() body: SignReportEvidenceUploadDto,
    @Req() request: ReportingRequest,
  ): Promise<ReportSignedUploadEnvelopeDto> {
    return {
      data: await this.reporting.signEvidenceUpload(body, requireActor(request)),
    };
  }

  @Post()
  @OptionalAuth()
  @Roles('USER', 'ADMIN')
  @ApiBearerAuth()
  @ApiSecurity({})
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: CreateGamblingReportEnvelopeDto })
  async create(
    @Body() body: CreateGamblingReportDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: ReportingRequest,
  ): Promise<CreateGamblingReportEnvelopeDto> {
    const data = await this.reporting.createReport(
      body,
      {
        actor: optionalActor(request),
        ip: extractClientIp(request),
        requestId: request.requestId ?? 'unknown',
      },
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('mine')
  @ApiBearerAuth()
  @Roles('USER')
  @ApiOkResponse({ type: GamblingReportSummaryListEnvelopeDto })
  listMine(
    @Query() query: ListReportsQueryDto,
    @Req() request: ReportingRequest,
  ): Promise<GamblingReportSummaryListEnvelopeDto> {
    return this.reporting.listMyReports(query, requireActor(request));
  }

  @Get(':id')
  @OptionalAuth()
  @Roles('USER', 'ADMIN')
  @ApiBearerAuth()
  @ApiSecurity({})
  @ApiHeader({
    name: 'X-Report-Token',
    required: false,
    description: 'Token pelacakan yang ditampilkan sekali saat laporan tamu dibuat. Wajib jika tanpa token Bearer.',
  })
  @ApiOkResponse({ type: GamblingReportDetailEnvelopeDto })
  async getDetail(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('x-report-token') guestToken: string | undefined,
    @Req() request: ReportingRequest,
  ): Promise<GamblingReportDetailEnvelopeDto> {
    return {
      data: await this.reporting.getReportDetail(id, {
        actor: optionalActor(request),
        ip: extractClientIp(request),
        guestToken,
      }),
    };
  }

  @Post(':id/evidences/:evidenceId/sign-download')
  @ApiBearerAuth()
  @Roles('USER', 'ADMIN')
  @ApiCreatedResponse({ type: ReportSignedDownloadEnvelopeDto })
  async signEvidenceDownload(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('evidenceId', ParseUUIDPipe) evidenceId: string,
    @Req() request: ReportingRequest,
  ): Promise<ReportSignedDownloadEnvelopeDto> {
    return {
      data: await this.reporting.signEvidenceDownload(
        id,
        evidenceId,
        requireActor(request),
      ),
    };
  }
}
