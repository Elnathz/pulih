import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  ConversationEnvelopeDto,
  ConversationListEnvelopeDto,
  EditMessageDto,
  ListMessagesQueryDto,
  MarkConversationReadDto,
  MessageEnvelopeDto,
  MessageListEnvelopeDto,
  MessagePhotoUrlEnvelopeDto,
  ReadReceiptEnvelopeDto,
  SendMessageDto,
  SendMessagePhotoDto,
} from './messaging.dto.js';
import { MAX_MESSAGE_PHOTO_BYTES } from './messaging-rules.js';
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

  @Post(':id/messages/photo')
  @Roles('USER', 'PARTNER')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: MAX_MESSAGE_PHOTO_BYTES + 1, files: 1, fields: 2, fieldSize: 4096, parts: 4 },
  }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: {
    type: 'object',
    required: ['clientMessageId', 'file'],
    properties: {
      clientMessageId: { type: 'string', format: 'uuid' },
      text: { type: 'string', maxLength: 1000 },
      file: { type: 'string', format: 'binary' },
    },
  } })
  @ApiCreatedResponse({ type: MessageEnvelopeDto })
  async sendMessagePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: SendMessagePhotoDto,
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
    @Req() request: MessagingRequest,
  ): Promise<MessageEnvelopeDto> {
    return { data: await this.messaging.sendMessagePhoto(id, input, file, actorOf(request)) };
  }

  @Get(':id/messages/:messageId')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async getMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Req() request: MessagingRequest,
  ): Promise<MessageEnvelopeDto> {
    return { data: await this.messaging.getMessage(id, messageId, actorOf(request)) };
  }

  @Get(':id/messages/:messageId/photo')
  @Roles('USER', 'PARTNER')
  @ApiOkResponse({ type: MessagePhotoUrlEnvelopeDto })
  async getMessagePhoto(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Req() request: MessagingRequest,
  ): Promise<MessagePhotoUrlEnvelopeDto> {
    return { data: await this.messaging.getMessagePhoto(id, messageId, actorOf(request)) };
  }

  @Patch(':id/messages/:messageId')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async editMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Body() input: EditMessageDto,
    @Req() request: MessagingRequest,
  ): Promise<MessageEnvelopeDto> {
    return { data: await this.messaging.changeMessage(id, messageId, actorOf(request), input) };
  }

  @Delete(':id/messages/:messageId')
  @Roles('USER', 'PARTNER', 'PROFESSIONAL')
  @ApiOkResponse({ type: MessageEnvelopeDto })
  async retractMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Req() request: MessagingRequest,
  ): Promise<MessageEnvelopeDto> {
    return { data: await this.messaging.changeMessage(id, messageId, actorOf(request)) };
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
