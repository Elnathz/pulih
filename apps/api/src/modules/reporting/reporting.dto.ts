import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  NotContains,
  ValidateNested,
} from 'class-validator';
import {
  GamblingReportCategory,
  GamblingReportChannel,
  GamblingReportReasonCode,
  GamblingReportStatus,
} from '../../generated/prisma/enums.js';

export const REPORT_EVIDENCE_ALLOWED_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export type ReportEvidenceMime = (typeof REPORT_EVIDENCE_ALLOWED_MIMES)[number];

export const REPORT_EVIDENCE_MAX_BYTES = 5_242_880;
export const REPORT_EVIDENCE_MAX_ITEMS = 3;

export const reportReporterTypes = ['USER', 'GUEST'] as const;
export type ReportReporterType = (typeof reportReporterTypes)[number];

export const officialChannelCodes = ['ADUAN_KONTEN', 'CEK_REKENING'] as const;
export type OfficialChannelCode = (typeof officialChannelCodes)[number];

const trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );

export class SignReportEvidenceUploadDto {
  @ApiProperty({ type: String, minLength: 1, maxLength: 160 })
  @trim()
  @IsString()
  @Length(1, 160)
  @NotContains('\u0000')
  fileName!: string;

  @ApiProperty({ enum: REPORT_EVIDENCE_ALLOWED_MIMES })
  @IsIn(REPORT_EVIDENCE_ALLOWED_MIMES)
  mime!: ReportEvidenceMime;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: REPORT_EVIDENCE_MAX_BYTES })
  @IsInt()
  @Min(1)
  @Max(REPORT_EVIDENCE_MAX_BYTES)
  sizeBytes!: number;
}

export class ReportEvidenceInputDto {
  @ApiProperty({ type: String, minLength: 10, maxLength: 260 })
  @trim()
  @IsString()
  @Length(10, 260)
  @NotContains('\u0000')
  objectKey!: string;

  @ApiProperty({ enum: REPORT_EVIDENCE_ALLOWED_MIMES })
  @IsIn(REPORT_EVIDENCE_ALLOWED_MIMES)
  mime!: ReportEvidenceMime;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: REPORT_EVIDENCE_MAX_BYTES })
  @IsInt()
  @Min(1)
  @Max(REPORT_EVIDENCE_MAX_BYTES)
  sizeBytes!: number;
}

export class CreateGamblingReportDto {
  @ApiProperty({ enum: GamblingReportCategory })
  @IsEnum(GamblingReportCategory)
  category!: GamblingReportCategory;

  @ApiProperty({ type: String, minLength: 2, maxLength: 80, example: 'Website' })
  @trim()
  @IsString()
  @Length(2, 80)
  @NotContains('\u0000')
  platform!: string;

  @ApiProperty({
    type: String,
    minLength: 3,
    maxLength: 500,
    description: 'Teks biasa target yang dilaporkan (tidak pernah di-fetch dan tidak menjadi hyperlink).',
  })
  @trim()
  @IsString()
  @Length(3, 500)
  @NotContains('\u0000')
  target!: string;

  @ApiPropertyOptional({ type: String, maxLength: 2000 })
  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(2000)
  @NotContains('\u0000')
  description?: string;

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString()
  observedAt!: string;

  @ApiPropertyOptional({
    type: Boolean,
    default: true,
    description: 'Khusus Guest: aktifkan untuk menerima token pelacakan sekali pakai.',
  })
  @IsOptional()
  @IsBoolean()
  enableTracking?: boolean;

  @ApiPropertyOptional({
    type: [ReportEvidenceInputDto],
    maxItems: REPORT_EVIDENCE_MAX_ITEMS,
    description: 'Khusus pengguna login; ditolak (422) bila dikirim oleh Guest.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(REPORT_EVIDENCE_MAX_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => ReportEvidenceInputDto)
  evidences?: ReportEvidenceInputDto[];
}

export class ListReportsQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,2}$/.test(value) ? Number(value) : value,
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;
}

export class ModerationReportsQueryDto extends ListReportsQueryDto {
  @ApiPropertyOptional({ enum: GamblingReportStatus })
  @IsOptional()
  @IsEnum(GamblingReportStatus)
  status?: GamblingReportStatus;
}

export class TransitionGamblingReportDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  revision!: number;

  @ApiProperty({ enum: GamblingReportStatus })
  @IsEnum(GamblingReportStatus)
  toStatus!: GamblingReportStatus;

  @ApiProperty({ enum: GamblingReportReasonCode })
  @IsEnum(GamblingReportReasonCode)
  reasonCode!: GamblingReportReasonCode;

  @ApiPropertyOptional({ enum: GamblingReportChannel })
  @IsOptional()
  @IsEnum(GamblingReportChannel)
  forwardingChannel?: GamblingReportChannel;

  @ApiPropertyOptional({ type: String, minLength: 3, maxLength: 200 })
  @IsOptional()
  @trim()
  @IsString()
  @Length(3, 200)
  @NotContains('\u0000')
  officialReference?: string;
}

export class ReportCursorMetaDto {
  @ApiPropertyOptional()
  nextCursor?: string;
}

export class ReportSignedUploadDto {
  @ApiProperty()
  objectKey!: string;

  @ApiProperty()
  uploadUrl!: string;

  @ApiProperty()
  token!: string;

  @ApiProperty({ type: 'integer' })
  expiresInSeconds!: number;

  @ApiProperty({ type: 'integer' })
  maxBytes!: number;
}

export class ReportSignedUploadEnvelopeDto {
  @ApiProperty({ type: ReportSignedUploadDto })
  data!: ReportSignedUploadDto;
}

export class ReportSignedDownloadDto {
  @ApiProperty()
  objectKey!: string;

  @ApiProperty()
  downloadUrl!: string;

  @ApiProperty({ type: 'integer' })
  expiresInSeconds!: number;
}

export class ReportSignedDownloadEnvelopeDto {
  @ApiProperty({ type: ReportSignedDownloadDto })
  data!: ReportSignedDownloadDto;
}

export class OfficialReportChannelDto {
  @ApiProperty({ enum: officialChannelCodes })
  code!: OfficialChannelCode;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: 'uri' })
  url!: string;

  @ApiProperty()
  guidance!: string;
}

export class ReportEvidenceItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  mime!: string;

  @ApiProperty({ type: 'integer' })
  sizeBytes!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  uploadedAt!: string;
}

export class ReportStatusHistoryItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: GamblingReportStatus, nullable: true })
  fromStatus!: GamblingReportStatus | null;

  @ApiProperty({ enum: GamblingReportStatus })
  toStatus!: GamblingReportStatus;

  @ApiProperty({ enum: GamblingReportReasonCode })
  reasonCode!: GamblingReportReasonCode;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class GamblingReportSummaryItemDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: GamblingReportCategory })
  category!: GamblingReportCategory;

  @ApiProperty()
  platform!: string;

  @ApiProperty({ description: 'Target dalam format teks non-klik (defanged).' })
  targetDisplay!: string;

  @ApiProperty({ enum: GamblingReportStatus })
  status!: GamblingReportStatus;

  @ApiProperty({ type: 'integer' })
  revision!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  observedAt!: string;

  @ApiProperty({ enum: GamblingReportChannel, nullable: true })
  forwardingChannel!: GamblingReportChannel | null;

  @ApiProperty({ type: OfficialReportChannelDto })
  officialChannel!: OfficialReportChannelDto;

  @ApiProperty({ type: 'integer' })
  evidenceCount!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class GamblingReportSummaryListEnvelopeDto {
  @ApiProperty({ type: [GamblingReportSummaryItemDto] })
  data!: GamblingReportSummaryItemDto[];

  @ApiPropertyOptional({ type: ReportCursorMetaDto })
  meta?: ReportCursorMetaDto;
}

export class GamblingReportDetailDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: reportReporterTypes })
  reporterType!: ReportReporterType;

  @ApiProperty()
  trackingEnabled!: boolean;

  @ApiProperty({ enum: GamblingReportCategory })
  category!: GamblingReportCategory;

  @ApiProperty()
  platform!: string;

  @ApiProperty({ description: 'Target dalam format teks non-klik (defanged).' })
  targetDisplay!: string;

  @ApiProperty({ type: String, nullable: true })
  description!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  observedAt!: string;

  @ApiProperty({ enum: GamblingReportStatus })
  status!: GamblingReportStatus;

  @ApiProperty({ type: 'integer' })
  revision!: number;

  @ApiProperty({ enum: GamblingReportChannel, nullable: true })
  forwardingChannel!: GamblingReportChannel | null;

  @ApiProperty({ type: String, nullable: true })
  officialReference!: string | null;

  @ApiProperty({
    description: 'Ringkasan teks biasa non-klik tanpa URL aktif untuk disalin ke kanal resmi.',
  })
  safeSummary!: string;

  @ApiProperty({ type: OfficialReportChannelDto })
  officialChannel!: OfficialReportChannelDto;

  @ApiProperty()
  nonRewardNotice!: string;

  @ApiProperty({ type: [ReportEvidenceItemDto] })
  evidences!: ReportEvidenceItemDto[];

  @ApiProperty({ type: [ReportStatusHistoryItemDto] })
  statusHistories!: ReportStatusHistoryItemDto[];

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class GamblingReportDetailEnvelopeDto {
  @ApiProperty({ type: GamblingReportDetailDto })
  data!: GamblingReportDetailDto;
}

export class CreateGamblingReportResultDto extends GamblingReportDetailDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Token pelacakan Guest 256-bit yang hanya dikembalikan satu kali saat pembuatan awal.',
  })
  guestTrackingToken!: string | null;
}

export class CreateGamblingReportEnvelopeDto {
  @ApiProperty({ type: CreateGamblingReportResultDto })
  data!: CreateGamblingReportResultDto;
}

export class ModerationGamblingReportItemDto extends GamblingReportDetailDto {
  @ApiProperty({
    type: 'integer',
    description: 'Jumlah laporan dengan target_hash yang sama (hanya untuk moderasi, tanpa membuka pelapor lain).',
  })
  duplicateCount!: number;

  @ApiProperty({
    description: 'True jika laporan ini dibuat oleh moderator yang sedang melihat antrean (tidak boleh memoderasi laporan sendiri).',
  })
  isOwnReport!: boolean;
}

export class ModerationGamblingReportListEnvelopeDto {
  @ApiProperty({ type: [ModerationGamblingReportItemDto] })
  data!: ModerationGamblingReportItemDto[];

  @ApiPropertyOptional({ type: ReportCursorMetaDto })
  meta?: ReportCursorMetaDto;
}
