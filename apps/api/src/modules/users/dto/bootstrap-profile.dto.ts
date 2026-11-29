import type { BootstrapProfileRequest } from '@pulih/contracts';
import { ApiProperty } from '@nestjs/swagger';
import { Equals, IsBoolean, IsString, IsTimeZone, Matches, MaxLength } from 'class-validator';

export class BootstrapProfileDto implements BootstrapProfileRequest {
  @ApiProperty({ maxLength: 32 })
  @IsString()
  @MaxLength(32)
  @Matches(/\S/)
  username!: string;

  @ApiProperty({ example: 'Asia/Jakarta' })
  @IsString()
  @IsTimeZone()
  timezone!: string;

  @ApiProperty({ enum: [true] })
  @IsBoolean()
  @Equals(true)
  adultConsent!: true;
}
