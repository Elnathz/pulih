import { ApiProperty } from '@nestjs/swagger';
import { requiredConsentPurposes, type RequiredConsentPurpose } from '../consent-version.js';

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

class ConsentDocumentsUnavailableDto {
  @ApiProperty({ enum: ['SERVICE_UNAVAILABLE'] }) code!: 'SERVICE_UNAVAILABLE';
  @ApiProperty() message!: string;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class ConsentDocumentsUnavailableEnvelopeDto {
  @ApiProperty({ type: ConsentDocumentsUnavailableDto }) error!: ConsentDocumentsUnavailableDto;
}
