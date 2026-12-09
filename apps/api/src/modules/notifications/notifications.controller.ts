import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  ListNotificationsQueryDto,
  NotificationEnvelopeDto,
  NotificationListEnvelopeDto,
  NotificationReadAllEnvelopeDto,
} from './notifications.dto.js';
import {
  NotificationsService,
  type NotificationActor,
} from './notifications.service.js';

type NotificationRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: NotificationRequest): NotificationActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    roles: request.identity.profile.roles,
    requestId: request.requestId,
  };
}

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: NotificationListEnvelopeDto })
  async list(
    @Query() query: ListNotificationsQueryDto,
    @Req() request: NotificationRequest,
  ): Promise<NotificationListEnvelopeDto> {
    return this.notifications.list(query, actorOf(request));
  }

  @Post('read-all')
  @HttpCode(200)
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: NotificationReadAllEnvelopeDto })
  async markAllRead(
    @Req() request: NotificationRequest,
  ): Promise<NotificationReadAllEnvelopeDto> {
    return {
      data: await this.notifications.markAllRead(actorOf(request)),
    };
  }

  @Post(':id/read')
  @HttpCode(200)
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: NotificationEnvelopeDto })
  async markRead(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: NotificationRequest,
  ): Promise<NotificationEnvelopeDto> {
    return {
      data: await this.notifications.markRead(id, actorOf(request)),
    };
  }
}
