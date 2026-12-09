import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  AppointmentStatus,
  AvailabilitySlotKind,
  AvailabilitySlotStatus,
  ProfessionalCategory,
} from '../../generated/prisma/enums.js';

export class CreateAvailabilitySlotDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    description:
      'Wajib diisi saat ADMIN menambah slot untuk profil profesional Mode Sandbox (user_id null); diabaikan/harus cocok untuk peran PROFESSIONAL.',
  })
  @IsOptional()
  @IsUUID()
  professionalId?: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-12T03:00:00Z' })
  @IsDateString()
  startsAt!: string;

  @ApiProperty({ type: String, format: 'date-time', example: '2026-12-12T03:30:00Z' })
  @IsDateString()
  endsAt!: string;

  @ApiPropertyOptional({ enum: AvailabilitySlotKind, default: 'FREE_INTRO' })
  @IsOptional()
  @IsEnum(AvailabilitySlotKind)
  kind?: AvailabilitySlotKind;

  @ApiPropertyOptional({
    type: String,
    example: '0',
    description: 'Tarif eksternal indikatif dalam IDR bulat (0/kosong untuk FREE_INTRO; Pulih tidak memproses pembayaran).',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(?:0|[1-9]\d{0,11})$/)
  feeIdr?: string;
}

export class CreateAppointmentDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  slotId!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CancelAppointmentDto {
  @ApiPropertyOptional({ type: String, maxLength: 250 })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}

export class RescheduleAppointmentDto {
  @ApiProperty({ type: String, format: 'uuid' })
  @IsUUID()
  newSlotId!: string;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ProfessionalItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ enum: ProfessionalCategory }) category!: ProfessionalCategory;
  @ApiProperty({ type: [String] }) specialties!: string[];
  @ApiProperty() serviceScope!: string;
  @ApiProperty() bio!: string;
  @ApiProperty() demoOnly!: boolean;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) verifiedAt!: string | null;
  @ApiProperty({ type: 'integer' }) openSlotCount!: number;
  @ApiProperty() sandboxNotice!: string;
  @ApiProperty() nonClinicalNotice!: string;
}

export class ProfessionalListEnvelopeDto {
  @ApiProperty({ type: [ProfessionalItemDto] }) data!: ProfessionalItemDto[];
}

export class AvailabilitySlotItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) professionalId!: string;
  @ApiProperty({ type: String, format: 'date-time' }) startsAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) endsAt!: string;
  @ApiProperty({ enum: AvailabilitySlotKind }) kind!: AvailabilitySlotKind;
  @ApiProperty({ type: String, nullable: true }) feeIdr!: string | null;
  @ApiProperty({ enum: AvailabilitySlotStatus }) status!: AvailabilitySlotStatus;
  @ApiProperty() demoOnly!: boolean;
}

export class AvailabilitySlotEnvelopeDto {
  @ApiProperty({ type: AvailabilitySlotItemDto }) data!: AvailabilitySlotItemDto;
}

export class AvailabilitySlotListEnvelopeDto {
  @ApiProperty({ type: [AvailabilitySlotItemDto] }) data!: AvailabilitySlotItemDto[];
}

export class AppointmentProfessionalSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ enum: ProfessionalCategory }) category!: ProfessionalCategory;
  @ApiProperty() demoOnly!: boolean;
}

export class AppointmentItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) slotId!: string;
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty({ enum: AppointmentStatus }) status!: AppointmentStatus;
  @ApiProperty() demoOnly!: boolean;
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty({ type: String, nullable: true }) cancelReason!: string | null;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) supersedesId!: string | null;
  @ApiProperty({ type: AppointmentProfessionalSummaryDto }) professional!: AppointmentProfessionalSummaryDto;
  @ApiProperty({ type: AvailabilitySlotItemDto }) slot!: AvailabilitySlotItemDto;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) conversationId!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) requestedAt!: string;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) confirmedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) cancelledAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) completedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) expiresAt!: string | null;
  @ApiProperty() sandboxNotice!: string;
  @ApiProperty() nonClinicalNotice!: string;
}

export class AppointmentEnvelopeDto {
  @ApiProperty({ type: AppointmentItemDto }) data!: AppointmentItemDto;
}

export class AppointmentListEnvelopeDto {
  @ApiProperty({ type: [AppointmentItemDto] }) data!: AppointmentItemDto[];
}
