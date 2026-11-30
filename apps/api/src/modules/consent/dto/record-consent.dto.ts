import type { ConsentPurpose, RecordConsentRequest } from '@pulih/contracts';
import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

const purposes: Record<ConsentPurpose, true> = {
  terms: true, privacy: true, screening: true, intervention: true, partner_summary: true, notifications: true,
};
export const CONSENT_PURPOSES = Object.keys(purposes) as ConsentPurpose[];

export class RecordConsentDto implements RecordConsentRequest {
  @ApiProperty({ enum: CONSENT_PURPOSES })
  @IsIn(CONSENT_PURPOSES)
  purpose!: ConsentPurpose;

  @ApiProperty({ maxLength: 64 })
  @IsString()
  @MaxLength(64)
  @Matches(/\S/)
  version!: string;

  @ApiProperty()
  @IsBoolean()
  granted!: boolean;

  @ApiProperty({ format: 'uuid', description: 'Unique ID for the consent record; reuse it on retries.' })
  @IsUUID()
  consentId!: string;
}
