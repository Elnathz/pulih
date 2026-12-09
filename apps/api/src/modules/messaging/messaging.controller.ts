import {
  Body,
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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  ConversationEnvelopeDto,
  ConversationListEnvelopeDto,
  ListMessagesQueryDto,
  MarkConversationReadDto,
  MessageEnvelopeDto,
  MessageListEnvelopeDto,
  ReadReceiptEnvelopeDto,
  SendMessageDto,
} from './messaging.dto.js';
import { MessagingService, type MessagingActor } from './messaging.service.js';

type MessagingRequest = Request & {
  identity?: RequestIdentity;
  requestId?: string;
};

function actorOf(request: MessagingRequest): MessagingActor {
  if (!request.identity?.profile || !request.requestId) {
    throw new ForbiddenException();
  }
  return {
    profileId: request.identity.profile.id,
    roles: request.identity.profile.roles,
    requestId: request.requestId,
  };
}

@ApiTags('messaging')
@ApiBearerAuth()
@Controller('conversations')
export class MessagingController {
  constructor(private readonly messaging: MessagingService) {}

  @Post('for-assignment/:assignmentId')
  @HttpCode(200)
  @Roles('USER', 'PARTNER')
  @ApiOkResponse({ type: ConversationEnvelopeDto })
  async openForAssignment(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @Req() request: MessagingRequest,
  ): Promise<ConversationEnvelopeDto> {
    return {
      data: await this.messaging.openForAssignment(
        assignmentId,
        actorOf(request),
      ),
    };
  }

  @Get()
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiOkResponse({ type: ConversationListEnvelopeDto })
  async listConversations(
    @Req() request: MessagingRequest,
  ): Promise<ConversationListEnvelopeDto> {
    return {
      data: await this.messaging.listConversations(actorOf(request)),
    };
  }

  @Get(':id/messages')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiOkResponse({ type: MessageListEnvelopeDto })
  async listMessages(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListMessagesQueryDto,
    @Req() request: MessagingRequest,
  ): Promise<MessageListEnvelopeDto> {
    return this.messaging.listMessages(id, query, actorOf(request));
  }

  @Post(':id/messages')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiCreatedResponse({ type: MessageEnvelopeDto })
  async sendMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: SendMessageDto,
    @Req() request: MessagingRequest,
  ): Promise<MessageEnvelopeDto> {
    return {
      data: await this.messaging.sendMessage(id, input, actorOf(request)),
    };
  }

  @Post(':id/read')
  @HttpCode(200)
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiOkResponse({ type: ReadReceiptEnvelopeDto })
  async markRead(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MarkConversationReadDto,
    @Req() request: MessagingRequest,
  ): Promise<ReadReceiptEnvelopeDto> {
    return {
      data: await this.messaging.markRead(id, input, actorOf(request)),
    };
  }
}
