import {
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  SignDownloadDto,
  SignUploadDto,
  SignedDownloadEnvelopeDto,
  SignedUploadEnvelopeDto,
} from './karya.dto.js';
import { KaryaService, type KaryaActor } from './karya.service.js';

type UploadRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: UploadRequest): KaryaActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    roles: request.identity.profile.roles,
    requestId: request.requestId,
  };
}

@ApiTags('uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly karya: KaryaService) {}

  @Post('sign')
  @Roles('USER', 'PARTNER')
  @ApiCreatedResponse({ type: SignedUploadEnvelopeDto })
  async signUpload(
    @Body() body: SignUploadDto,
    @Req() request: UploadRequest,
  ): Promise<SignedUploadEnvelopeDto> {
    return { data: await this.karya.signUpload(body, actorOf(request)) };
  }

  @Post('sign-download')
  @Roles('USER', 'PARTNER', 'ADMIN')
  @ApiCreatedResponse({ type: SignedDownloadEnvelopeDto })
  async signDownload(
    @Body() body: SignDownloadDto,
    @Req() request: UploadRequest,
  ): Promise<SignedDownloadEnvelopeDto> {
    return { data: await this.karya.signDownload(body, actorOf(request)) };
  }
}
