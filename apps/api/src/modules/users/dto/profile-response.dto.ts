import type { UserProfile } from '@pulih/contracts';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileResponseDto implements UserProfile {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() username!: string;
  @ApiProperty() timezone!: string;
  @ApiProperty() locale!: string;
  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED', 'DELETION_PENDING'] }) status!: UserProfile['status'];
  @ApiProperty() adultConfirmed!: boolean;
  @ApiProperty() hideStreak!: boolean;
  @ApiProperty({ type: [String] }) roles!: string[];
}

export class ProfileEnvelopeDto {
  @ApiProperty({ type: ProfileResponseDto }) data!: ProfileResponseDto;
}

class ProfileSetupRequiredDto {
  @ApiProperty({ enum: ['PROFILE_SETUP_REQUIRED'] }) code!: 'PROFILE_SETUP_REQUIRED';
  @ApiProperty() message!: string;
  @ApiProperty({ format: 'uuid' }) requestId!: string;
}

export class ProfileSetupRequiredEnvelopeDto {
  @ApiProperty({ type: ProfileSetupRequiredDto }) error!: ProfileSetupRequiredDto;
}
