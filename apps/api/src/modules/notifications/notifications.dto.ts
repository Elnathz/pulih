import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { NotificationType } from '../../generated/prisma/enums.js';

export class ListNotificationsQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;

  @ApiPropertyOptional({ maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;

  @ApiPropertyOptional({ type: Boolean, default: false })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  unreadOnly?: boolean;
}

export class NotificationItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: NotificationType })
  type!: NotificationType;

  @ApiProperty()
  entityType!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  entityId!: string | null;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty({ type: String, nullable: true })
  actionHref!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  readAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class NotificationListMetaDto {
  @ApiProperty({ type: 'integer' })
  unreadCount!: number;

  @ApiProperty()
  hasMore!: boolean;

  @ApiPropertyOptional({ type: String })
  nextCursor?: string;
}

export class NotificationListEnvelopeDto {
  @ApiProperty({ type: [NotificationItemDto] })
  data!: NotificationItemDto[];

  @ApiProperty({ type: NotificationListMetaDto })
  meta!: NotificationListMetaDto;
}

export class NotificationEnvelopeDto {
  @ApiProperty({ type: NotificationItemDto })
  data!: NotificationItemDto;
}

export class NotificationReadAllDto {
  @ApiProperty({ type: 'integer' })
  markedCount!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  markedAt!: string;
}

export class NotificationReadAllEnvelopeDto {
  @ApiProperty({ type: NotificationReadAllDto })
  data!: NotificationReadAllDto;
}
