import type { UpdateProfileRequest } from '@pulih/contracts';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsTimeZone, Matches, MaxLength, ValidateIf } from 'class-validator';

export class UpdateProfileDto implements UpdateProfileRequest {
  @ApiPropertyOptional({ maxLength: 32 })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(32)
  @Matches(/\S/)
  username?: string;

  @ApiPropertyOptional({ example: 'Asia/Jakarta' })
  @ValidateIf((_object, value: unknown) => value !== undefined)
  @IsString()
  @IsTimeZone()
  timezone?: string;
}
