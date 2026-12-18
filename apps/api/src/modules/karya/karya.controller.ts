import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
  CreateSubmissionDto,
  DeleteUserSkillEnvelopeDto,
  JobDisputeEnvelopeDto,
  KaryaAssignmentEnvelopeDto,
  KaryaAssignmentListEnvelopeDto,
  KaryaAssignmentsQueryDto,
  KaryaEarningsEnvelopeDto,
  KaryaJobEnvelopeDto,
  KaryaJobListEnvelopeDto,
  KaryaJobsQueryDto,
  KaryaLevelEnvelopeDto,
  OpenDisputeDto,
  ReviewSubmissionDto,
  SkillListEnvelopeDto,
  SignedDownloadEnvelopeDto,
  SubmitPaymentProofDto,
  SetKaryaLevelVisibilityDto,
  UpsertUserSkillDto,
  UserSkillEnvelopeDto,
  UserSkillListEnvelopeDto,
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
@Controller('karya')
export class KaryaController {
  constructor(private readonly karya: KaryaService) {}

  @Get('level')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaLevelEnvelopeDto })
  async getLevel(@Req() request: KaryaRequest): Promise<KaryaLevelEnvelopeDto> {
    return { data: await this.karya.getLevel(actorOf(request).profileId) };
  }

  @Put('level/visibility')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaLevelEnvelopeDto })
  async setLevelVisibility(
    @Req() request: KaryaRequest,
    @Body() body: SetKaryaLevelVisibilityDto,
  ): Promise<KaryaLevelEnvelopeDto> {
    return { data: await this.karya.setLevelVisibility(actorOf(request).profileId, body.showInCommunity) };
  }

  @Get('earnings')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaEarningsEnvelopeDto })
  async getEarnings(@Req() request: KaryaRequest): Promise<KaryaEarningsEnvelopeDto> {
    return { data: await this.karya.getEarnings(actorOf(request).profileId) };
  }

  @Get('skills')
  @Roles('USER', 'PARTNER', 'ADMIN')
  @ApiOkResponse({ type: SkillListEnvelopeDto })
  async listSkills(): Promise<SkillListEnvelopeDto> {
    return { data: await this.karya.listSkills() };
  }

  @Get('my-skills')
  @Roles('USER')
  @ApiOkResponse({ type: UserSkillListEnvelopeDto })
  async listMySkills(
    @Req() request: KaryaRequest,
  ): Promise<UserSkillListEnvelopeDto> {
    return { data: await this.karya.listMySkills(actorOf(request)) };
  }

  @Put('my-skills/:skillCode')
  @Roles('USER')
  @ApiOkResponse({ type: UserSkillEnvelopeDto })
  async upsertMySkill(
    @Param('skillCode') skillCode: string,
    @Body() body: UpsertUserSkillDto,
    @Req() request: KaryaRequest,
  ): Promise<UserSkillEnvelopeDto> {
    return {
      data: await this.karya.upsertMySkill(skillCode, body, actorOf(request)),
    };
  }

  @Delete('my-skills/:skillCode')
  @Roles('USER')
  @ApiOkResponse({ type: DeleteUserSkillEnvelopeDto })
  async deleteMySkill(
    @Param('skillCode') skillCode: string,
    @Req() request: KaryaRequest,
  ): Promise<DeleteUserSkillEnvelopeDto> {
    return {
      data: await this.karya.deleteMySkill(skillCode, actorOf(request)),
    };
  }

  @Get('jobs')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaJobListEnvelopeDto })
  listOpenJobs(
    @Query() query: KaryaJobsQueryDto,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobListEnvelopeDto> {
    return this.karya.listOpenJobs(query, actorOf(request).profileId);
  }

  @Get('jobs/:id/cover')
  @Roles('USER', 'PARTNER', 'ADMIN')
  @ApiOkResponse({ type: SignedDownloadEnvelopeDto })
  async getJobCover(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: KaryaRequest,
  ): Promise<SignedDownloadEnvelopeDto> {
    return { data: await this.karya.signJobCover(id, actorOf(request)) };
  }

  @Get('jobs/:id')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaJobEnvelopeDto })
  async getOpenJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: KaryaRequest,
  ): Promise<KaryaJobEnvelopeDto> {
    return { data: await this.karya.getOpenJob(id, actorOf(request).profileId) };
  }

  @Post('jobs/:id/claim')
  @Roles('USER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaAssignmentEnvelopeDto })
  async claimJob(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    const data = await this.karya.claimJob(
      id,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Get('assignments')
  @Roles('USER', 'PARTNER')
  @ApiOkResponse({ type: KaryaAssignmentListEnvelopeDto })
  listAssignments(
    @Req() request: KaryaRequest,
    @Query() query: KaryaAssignmentsQueryDto,
  ): Promise<KaryaAssignmentListEnvelopeDto> {
    return this.karya.listAssignments(actorOf(request), query);
  }

  @Get('assignments/:id')
  @Roles('USER', 'PARTNER')
  @ApiOkResponse({ type: KaryaAssignmentEnvelopeDto })
  async getAssignment(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    return { data: await this.karya.getAssignment(id, actorOf(request)) };
  }

  @Post('assignments/:id/start')
  @Roles('USER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaAssignmentEnvelopeDto })
  async startAssignment(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    const data = await this.karya.startAssignment(
      id,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('assignments/:id/submissions')
  @Roles('USER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaAssignmentEnvelopeDto })
  async createSubmission(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: CreateSubmissionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    const data = await this.karya.createSubmission(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('submissions/:id/review')
  @Roles('PARTNER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaAssignmentEnvelopeDto })
  async reviewSubmission(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ReviewSubmissionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    const data = await this.karya.reviewSubmission(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('assignments/:id/disputes')
  @Roles('USER', 'PARTNER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: JobDisputeEnvelopeDto })
  async openDispute(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: OpenDisputeDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<JobDisputeEnvelopeDto> {
    const data = await this.karya.openDispute(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('assignments/:id/payment-proof')
  @Roles('PARTNER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaAssignmentEnvelopeDto })
  async submitPaymentProof(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: SubmitPaymentProofDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    const data = await this.karya.submitPaymentProof(
      id,
      body,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }

  @Post('assignments/:id/confirm-payment')
  @Roles('USER')
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUID v4' })
  @ApiCreatedResponse({ type: KaryaAssignmentEnvelopeDto })
  async confirmPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Headers('idempotency-key') key: string | undefined,
    @Req() request: KaryaRequest,
  ): Promise<KaryaAssignmentEnvelopeDto> {
    const data = await this.karya.confirmPayment(
      id,
      actorOf(request),
      requireIdempotencyKey(key),
    );
    return { data };
  }
}
