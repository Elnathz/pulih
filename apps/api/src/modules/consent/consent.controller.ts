import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, HttpCode, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiHeader, ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { AllowConsentSetup, Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import { ConsentService } from './consent.service.js';
import { listOptionalConsentVersions, listRequiredConsentDocuments } from './consent-version.js';
import {
  ConsentDocumentsEnvelopeDto,
  ConsentDocumentsUnavailableEnvelopeDto,
  OptionalConsentVersionsEnvelopeDto,
} from './dto/consent-document.dto.js';
import { ConsentEnvelopeDto, ConsentListEnvelopeDto } from './dto/consent-response.dto.js';
import { RecordConsentDto } from './dto/record-consent.dto.js';

@ApiTags('me')
@ApiBearerAuth()
@AllowConsentSetup()
@Controller('me')
export class ConsentController {
  constructor(private readonly consent: ConsentService) {}

  @Get('consent-versions')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: ConsentDocumentsEnvelopeDto })
  @ApiServiceUnavailableResponse({
    description: 'Required consent documents are unavailable.',
    type: ConsentDocumentsUnavailableEnvelopeDto,
  })
  documents(): ConsentDocumentsEnvelopeDto {
    return { data: listRequiredConsentDocuments(process.env.CONSENT_CURRENT_VERSIONS) };
  }

  @Get('optional-consent-versions')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: OptionalConsentVersionsEnvelopeDto })
  optionalVersions(): OptionalConsentVersionsEnvelopeDto {
    return { data: listOptionalConsentVersions(process.env.CONSENT_CURRENT_VERSIONS) };
  }

  @Get('consents')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: ConsentListEnvelopeDto })
  async list(@Req() request: Request & { identity?: RequestIdentity }): Promise<ConsentListEnvelopeDto> {
    if (!request.identity?.profile) throw new ForbiddenException();
    return { data: await this.consent.list(request.identity.profile.id) };
  }

  @Post('consents')
  @HttpCode(200)
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiBody({ type: RecordConsentDto })
  @ApiHeader({ name: 'Idempotency-Key', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiOkResponse({ type: ConsentEnvelopeDto })
  async record(@Req() request: Request & { identity?: RequestIdentity; requestId?: string },
    @Body() input: RecordConsentDto,
    @Headers('idempotency-key') idempotencyKey: string | undefined): Promise<ConsentEnvelopeDto> {
    if (!request.identity?.profile || !request.requestId) throw new ForbiddenException();
    if (!idempotencyKey || !isUUID(idempotencyKey)) throw new BadRequestException();
    return { data: await this.consent.record(request.identity.authUserId, request.identity.profile.id, input, request.requestId, idempotencyKey) };
  }
}
