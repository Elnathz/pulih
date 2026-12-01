import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  optionalConsentPurposes,
  requiredConsentPurposes,
  type OptionalConsentPurpose,
  type RequiredConsentPurpose,
} from '../consent-version.js';

export class ConsentDocumentDto {
  @ApiProperty({ enum: [...requiredConsentPurposes] })
  purpose!: RequiredConsentPurpose;

  @ApiProperty({ type: String, maxLength: 64 })
  version!: string;

  @ApiProperty({ type: String, format: 'uri' })
  documentUrl!: string;
}

export class ConsentDocumentsEnvelopeDto {
  @ApiProperty({ type: [ConsentDocumentDto] })
  data!: ConsentDocumentDto[];
}

export class OptionalConsentVersionDto {
  @ApiProperty({ enum: [...optionalConsentPurposes] })
  purpose!: OptionalConsentPurpose;

  @ApiProperty({ type: String, maxLength: 64 })
  version!: string;

  @ApiPropertyOptional({ type: String, format: 'uri' })
  documentUrl?: string;
}

export class OptionalConsentVersionsEnvelopeDto {
  @ApiProperty({ type: [OptionalConsentVersionDto] })
  data!: OptionalConsentVersionDto[];
}

class ConsentDocumentsUnavailableDto {
  @ApiProperty({ enum: ['SERVICE_UNAVAILABLE'] }) code!: 'SERVICE_UNAVAILABLE';
  @ApiProperty() message!: string;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class ConsentDocumentsUnavailableEnvelopeDto {
  @ApiProperty({ type: ConsentDocumentsUnavailableDto }) error!: ConsentDocumentsUnavailableDto;
}
