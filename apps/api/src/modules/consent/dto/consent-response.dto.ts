import { ApiProperty } from '@nestjs/swagger';
import type { ConsentPurpose, ConsentRecord } from '@pulih/contracts';
import { CONSENT_PURPOSES } from './record-consent.dto.js';

export class ConsentResponseDto implements ConsentRecord {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: CONSENT_PURPOSES }) purpose!: ConsentPurpose;
  @ApiProperty() version!: string;
  @ApiProperty({ format: 'date-time' }) grantedAt!: string;
  @ApiProperty({ format: 'date-time', nullable: true, type: String }) revokedAt!: string | null;
}

export class ConsentEnvelopeDto {
  @ApiProperty({ type: ConsentResponseDto }) data!: ConsentResponseDto;
}

export class ConsentListEnvelopeDto {
  @ApiProperty({ type: [ConsentResponseDto] }) data!: ConsentResponseDto[];
}
