import type { UserProfile } from '@pulih/contracts';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileResponseDto implements UserProfile {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() username!: string;
  @ApiProperty() timezone!: string;
  @ApiProperty() locale!: string;
  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED', 'DELETION_PENDING'] }) status!: UserProfile['status'];
  @ApiProperty() adultConfirmed!: boolean;
  @ApiProperty({ type: [String] }) roles!: string[];
}

export class ProfileEnvelopeDto {
  @ApiProperty({ type: ProfileResponseDto }) data!: ProfileResponseDto;
}
