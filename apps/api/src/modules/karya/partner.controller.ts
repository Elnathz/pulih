import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  ApplyPartnerProfileDto,
  ClosePartnerJobDto,
  CreatePartnerJobDto,
  KaryaJobEnvelopeDto,
  KaryaJobListEnvelopeDto,
  KaryaPageQueryDto,
  PartnerProfileEnvelopeDto,
  UpdatePartnerJobDto,
} from './karya.dto.js';
import { KaryaService, type KaryaActor } from './karya.service.js';

type KaryaRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: KaryaRequest): KaryaActor {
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

@ApiTags('karya')
@ApiBearerAuth()
@Controller('partner')
export class PartnerController {
  constructor(private readonly karya: KaryaService) {}

  @Get('profile')
  @Roles('USER', 'PARTNER')
  @ApiOkResponse({ type: PartnerProfileEnvelopeDto })
  async getMyProfile(
    @Req() request: KaryaRequest,
  ): Promise<PartnerProfileEnvelopeDto> {
    return { data: await this.karya.getMyPartnerProfile(actorOf(request).profileId) };
  }

  @Post('profile')
  @Roles('USER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: PartnerProfileEnvelopeDto })
  async applyProfile(
    @Body() body: ApplyPartnerProfileDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<PartnerProfileEnvelopeDto> {
    const data = await this.karya.applyPartnerProfile(
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('jobs')
  @Roles('PARTNER')
  @ApiOkResponse({ type: KaryaJobListEnvelopeDto })
  listPartnerJobs(
    @Req() request: KaryaRequest,
    @Query() query: KaryaPageQueryDto,
  ): Promise<KaryaJobListEnvelopeDto> {
    return this.karya.listPartnerJobs(actorOf(request).profileId, query);
  }

  @Get('jobs/:id')
  @Roles('PARTNER')
  @ApiOkResponse({ type: KaryaJobEnvelopeDto })
  async getPartnerJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    return {
      data: await this.karya.getPartnerJob(actorOf(request).profileId, id),
    };
  }

  @Post('jobs')
  @Roles('PARTNER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaJobEnvelopeDto })
  async createJob(
    @Body() body: CreatePartnerJobDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    const data = await this.karya.createPartnerJob(
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Patch('jobs/:id')
  @Roles('PARTNER')
  @ApiOkResponse({ type: KaryaJobEnvelopeDto })
  async updateJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdatePartnerJobDto,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    const data = await this.karya.updatePartnerJob(id, body, actorOf(request));
    return { data };
  }

  @Post('jobs/:id/submit-review')
  @Roles('PARTNER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaJobEnvelopeDto })
  async submitForReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    const data = await this.karya.submitJobForReview(
      id,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('jobs/:id/close')
  @Roles('PARTNER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaJobEnvelopeDto })
  async closeJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ClosePartnerJobDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    const data = await this.karya.closePartnerJob(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }
}
