import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Param,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { isUUID } from 'class-validator';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  CheckinListEnvelopeDto,
  CheckinRangeDto,
  CheckinSaveEnvelopeDto,
  PutCheckinDto,
  RecoverySummaryEnvelopeDto,
} from './recovery.dto.js';
import { RecoveryService } from './recovery.service.js';

type RecoveryRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function subject(request: RecoveryRequest) {
  if (!request.identity?.profile || !request.requestId)
    throw new ForbiddenException();
  return {
    identity: request.identity,
    profile: request.identity.profile,
    requestId: request.requestId,
  };
}

@ApiTags('recovery')
@ApiBearerAuth()
@Roles('USER')
@Controller('recovery')
export class RecoveryController {
  constructor(private readonly recovery: RecoveryService) {}

  @Get('checkins')
  @ApiOkResponse({ type: CheckinListEnvelopeDto })
  async list(@Req() request: RecoveryRequest, @Query() query: CheckinRangeDto) {
    return {
      data: await this.recovery.list(
        subject(request).profile.id,
        query.from,
        query.to,
      ),
    };
  }

  @Get('summary')
  @ApiOkResponse({ type: RecoverySummaryEnvelopeDto })
  async summary(@Req() request: RecoveryRequest) {
    const { profile } = subject(request);
    return { data: await this.recovery.summary(profile.id, profile.timezone) };
  }

  @Put('checkins/:localDate')
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiParam({
    name: 'localDate',
    required: true,
    schema: { type: 'string', format: 'date' },
  })
  @ApiOkResponse({ type: CheckinSaveEnvelopeDto })
  async save(
    @Req() request: RecoveryRequest,
    @Param('localDate') localDate: string,
    @Headers('idempotency-key') key: string | undefined,
    @Body() input: PutCheckinDto,
  ) {
    if (!key || !isUUID(key)) throw new BadRequestException();
    const { identity, profile, requestId } = subject(request);
    return {
      data: await this.recovery.save(
        localDate,
        input,
        {
          profileId: profile.id,
          authUserId: identity.authUserId,
          requestId,
        },
        key.toLowerCase(),
      ),
    };
  }
}
