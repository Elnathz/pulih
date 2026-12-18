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
  AdminDisputeEnvelopeDto,
  AdminDisputeListEnvelopeDto,
  AdminDisputesQueryDto,
  AdminJobDecisionDto,
  AdminJobsQueryDto,
  AdminPartnerDecisionDto,
  AdminPartnersQueryDto,
  KaryaJobEnvelopeDto,
  KaryaJobListEnvelopeDto,
  PartnerListEnvelopeDto,
  PartnerProfileEnvelopeDto,
  ResolveDisputeDto,
  SaveKaryaSkillDto,
  SaveSkillCategoryDto,
  SkillCatalogEnvelopeDto,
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
@Roles('ADMIN')
@Controller('admin')
export class AdminKaryaController {
  constructor(private readonly karya: KaryaService) {}

  @Get('karya/skill-catalog')
  @ApiOkResponse({ type: SkillCatalogEnvelopeDto })
  async getSkillCatalog(): Promise<SkillCatalogEnvelopeDto> {
    return { data: await this.karya.getSkillCatalog() };
  }

  @Put('karya/skill-categories/:code')
  @ApiOkResponse({ type: SkillCatalogEnvelopeDto })
  async saveSkillCategory(@Param('code') code: string, @Body() body: SaveSkillCategoryDto, @Req() request: KaryaRequest): Promise<SkillCatalogEnvelopeDto> {
    await this.karya.saveSkillCategory(code, body, actorOf(request));
    return this.getSkillCatalog();
  }

  @Put('karya/skills/:code')
  @ApiOkResponse({ type: SkillCatalogEnvelopeDto })
  async saveSkill(@Param('code') code: string, @Body() body: SaveKaryaSkillDto, @Req() request: KaryaRequest): Promise<SkillCatalogEnvelopeDto> {
    await this.karya.saveSkill(code, body, actorOf(request));
    return this.getSkillCatalog();
  }

  @Get('partners')
  @ApiOkResponse({ type: PartnerListEnvelopeDto })
  listPartners(
    @Query() query: AdminPartnersQueryDto,
  ): Promise<PartnerListEnvelopeDto> {
    return this.karya.listAdminPartners(query);
  }

  @Post('partners/:id/decision')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: PartnerProfileEnvelopeDto })
  async decidePartner(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminPartnerDecisionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<PartnerProfileEnvelopeDto> {
    const data = await this.karya.decidePartner(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('jobs')
  @ApiOkResponse({ type: KaryaJobListEnvelopeDto })
  listJobs(@Query() query: AdminJobsQueryDto): Promise<KaryaJobListEnvelopeDto> {
    return this.karya.listAdminJobs(query);
  }

  @Post('jobs/:id/decision')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaJobEnvelopeDto })
  async decideJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminJobDecisionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    const data = await this.karya.decideAdminJob(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('disputes')
  @ApiOkResponse({ type: AdminDisputeListEnvelopeDto })
  listDisputes(
    @Query() query: AdminDisputesQueryDto,
  ): Promise<AdminDisputeListEnvelopeDto> {
    return this.karya.listAdminDisputes(query);
  }

  @Post('disputes/:id/resolve')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: AdminDisputeEnvelopeDto })
  async resolveDispute(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ResolveDisputeDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<AdminDisputeEnvelopeDto> {
    const data = await this.karya.resolveDispute(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }
}
