import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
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
import { Public, Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  CreateInterventionSessionDto,
  InterventionSessionEnvelopeDto,
  InterventionSessionsListEnvelopeDto,
  InterventionSessionsQueryDto,
  InterventionTemplatesEnvelopeDto,
  InterventionTemplatesQueryDto,
} from './intervention.dto.js';
import { InterventionService } from './intervention.service.js';

type InterventionRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function subject(request: InterventionRequest) {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    identity: request.identity,
    profile: request.identity.profile,
    requestId: request.requestId,
  };
}

@ApiTags('interventions')
@Controller('interventions')
export class InterventionController {
  constructor(private readonly intervention: InterventionService) {}

  @Public()
  @Get('templates')
  @ApiOkResponse({ type: InterventionTemplatesEnvelopeDto })
  async templates(
    @Query() query: InterventionTemplatesQueryDto,
  ): Promise<InterventionTemplatesEnvelopeDto> {
    return { data: await this.intervention.listTemplates(query) };
  }

  @ApiBearerAuth()
  @Roles('USER')
  @Post('sessions')
  @HttpCode(200)
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiOkResponse({ type: InterventionSessionEnvelopeDto })
  async createSession(
    @Req() request: InterventionRequest,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: CreateInterventionSessionDto,
  ): Promise<InterventionSessionEnvelopeDto> {
    if (!key || !isUUID(key)) throw new BadRequestException();
    const { identity, profile, requestId } = subject(request);
    return {
      data: await this.intervention.createSession(
        input,
        {
          profileId: profile.id,
          authUserId: identity.authUserId,
          requestId,
        },
        key,
      ),
    };
  }

  @ApiBearerAuth()
  @Roles('USER')
  @Get('sessions')
  @ApiOkResponse({ type: InterventionSessionsListEnvelopeDto })
  async listSessions(
    @Req() request: InterventionRequest,
    @Query() query: InterventionSessionsQueryDto,
  ): Promise<InterventionSessionsListEnvelopeDto> {
    const { profile } = subject(request);
    return this.intervention.listSessions(profile.id, query);
  }
}
