import { Body, Controller, ForbiddenException, Get, HttpCode, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AllowConsentSetup, Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import { ConsentService } from './consent.service.js';
import { ConsentEnvelopeDto, ConsentListEnvelopeDto } from './dto/consent-response.dto.js';
import { RecordConsentDto } from './dto/record-consent.dto.js';

@ApiTags('me')
@ApiBearerAuth()
@AllowConsentSetup()
@Controller('me/consents')
export class ConsentController {
  constructor(private readonly consent: ConsentService) {}

  @Get()
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: ConsentListEnvelopeDto })
  async list(@Req() request: Request & { identity?: RequestIdentity }): Promise<ConsentListEnvelopeDto> {
    if (!request.identity?.profile) throw new ForbiddenException();
    return { data: await this.consent.list(request.identity.profile.id) };
  }

  @Post()
  @HttpCode(200)
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiBody({ type: RecordConsentDto })
  @ApiOkResponse({ type: ConsentEnvelopeDto })
  async record(@Req() request: Request & { identity?: RequestIdentity; requestId?: string },
    @Body() input: RecordConsentDto): Promise<ConsentEnvelopeDto> {
    if (!request.identity?.profile || !request.requestId) throw new ForbiddenException();
    return { data: await this.consent.record(request.identity.authUserId, request.identity.profile.id, input, request.requestId) };
  }
}
