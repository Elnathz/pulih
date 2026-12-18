import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const CONVERSATION_KINDS = ['JOB', 'CONSULTATION'] as const;
const CONVERSATION_STATUSES = ['OPEN', 'READ_ONLY', 'CLOSED'] as const;

export class ListMessagesQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({
    maxLength: 200,
    description:
      'Cursor maju untuk polling pesan lebih baru daripada cursor. Tidak boleh dipakai bersamaan dengan before.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;

  @ApiPropertyOptional({
    maxLength: 200,
    description:
      'Cursor mundur untuk memuat riwayat pesan lebih lama sebelum cursor. Tanpa cursor/before, endpoint mengembalikan pesan terbaru.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  before?: string;
}

export class EditMessageDto {
  @ApiProperty({ minLength: 1, maxLength: 1000 })
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  text!: string;
}

export class SendMessageDto extends EditMessageDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  clientMessageId!: string;
}

export class SendMessagePhotoDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  clientMessageId!: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  text?: string;
}

export class MarkConversationReadDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  lastReadMessageId!: string;
}

export class ConversationParticipantDto {
  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty()
  username!: string;

  @ApiProperty()
  roleLabel!: string;
}

export class ConversationReadAnchorDto {
  @ApiProperty({ format: 'uuid' }) messageId!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}

export class ConversationItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: CONVERSATION_KINDS })
  kind!: (typeof CONVERSATION_KINDS)[number];

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  assignmentId!: string | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  appointmentId!: string | null;

  @ApiProperty()
  contextTitle!: string;

  @ApiProperty({ enum: CONVERSATION_STATUSES })
  status!: (typeof CONVERSATION_STATUSES)[number];

  @ApiProperty()
  canWrite!: boolean;

  @ApiProperty()
  unreadCount!: number;

  @ApiProperty({ type: String, nullable: true })
  lastMessageAt!: string | null;

  @ApiProperty({ type: [ConversationParticipantDto] })
  participants!: ConversationParticipantDto[];

  @ApiPropertyOptional({ type: ConversationReadAnchorDto })
  peerReadThrough?: ConversationReadAnchorDto;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class ConversationEnvelopeDto {
  @ApiProperty({ type: ConversationItemDto })
  data!: ConversationItemDto;
}

export class ConversationListEnvelopeDto {
  @ApiProperty({ type: [ConversationItemDto] })
  data!: ConversationItemDto[];
}

export const MESSAGE_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png'] as const;

export class MessagePhotoDto {
  @ApiProperty({ enum: MESSAGE_PHOTO_MIME_TYPES })
  mimeType!: (typeof MESSAGE_PHOTO_MIME_TYPES)[number];
}

export class MessageItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  conversationId!: string;

  @ApiProperty({ format: 'uuid' })
  senderId!: string;

  @ApiProperty()
  senderUsername!: string;

  @ApiProperty({ format: 'uuid' })
  clientMessageId!: string;

  @ApiProperty()
  text!: string;

  @ApiProperty()
  isMine!: boolean;

  @ApiProperty()
  createdAt!: string;

  @ApiPropertyOptional({ format: 'date-time' })
  editedAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  removedAt?: string;

  @ApiPropertyOptional({ type: MessagePhotoDto })
  photo?: MessagePhotoDto;
}

export class MessageEnvelopeDto {
  @ApiProperty({ type: MessageItemDto })
  data!: MessageItemDto;
}

export class MessagePhotoUrlDto {
  @ApiProperty({ format: 'uri' })
  url!: string;

  @ApiProperty()
  expiresIn!: number;
}

export class MessagePhotoUrlEnvelopeDto {
  @ApiProperty({ type: MessagePhotoUrlDto })
  data!: MessagePhotoUrlDto;
}

export class MessageListMetaDto {
  @ApiProperty()
  hasMore!: boolean;

  @ApiPropertyOptional({ type: String })
  nextCursor?: string;

  @ApiPropertyOptional({ type: String })
  prevCursor?: string;
}

export class MessageListEnvelopeDto {
  @ApiProperty({ type: [MessageItemDto] })
  data!: MessageItemDto[];

  @ApiProperty({ type: MessageListMetaDto })
  meta!: MessageListMetaDto;
}

export class ReadReceiptDto {
  @ApiProperty({ format: 'uuid' })
  conversationId!: string;

  @ApiProperty({ format: 'uuid' })
  lastReadMessageId!: string;

  @ApiProperty()
  markedAt!: string;
}

export class ReadReceiptEnvelopeDto {
  @ApiProperty({ type: ReadReceiptDto })
  data!: ReadReceiptDto;
}
