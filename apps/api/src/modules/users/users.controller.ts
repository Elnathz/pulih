import { Body, Controller, ForbiddenException, Get, HttpCode, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AllowConsentSetup, AllowUninitialized, Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import { BootstrapProfileDto } from './dto/bootstrap-profile.dto.js';
import { ProfileEnvelopeDto } from './dto/profile-response.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post('bootstrap')
  @HttpCode(200)
  @AllowUninitialized()
  @ApiBody({ type: BootstrapProfileDto })
  @ApiOkResponse({ type: ProfileEnvelopeDto })
  async bootstrap(
    @Req() request: Request & { identity?: RequestIdentity; requestId?: string },
    @Body() input: BootstrapProfileDto,
  ): Promise<ProfileEnvelopeDto> {
    if (!request.identity || !request.requestId) throw new ForbiddenException();
    const data = await this.users.bootstrap(request.identity.authUserId, input, request.requestId);
    return { data };
  }

  @Get()
  @AllowConsentSetup()
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiOkResponse({ type: ProfileEnvelopeDto })
  getMe(@Req() request: Request & { identity?: RequestIdentity }): ProfileEnvelopeDto {
    if (!request.identity?.profile) throw new ForbiddenException();
    return { data: request.identity.profile };
  }

  @Patch()
  @Roles('USER', 'PARTNER', 'PROFESSIONAL', 'MODERATOR', 'ADMIN')
  @ApiBody({ type: UpdateProfileDto })
  @ApiOkResponse({ type: ProfileEnvelopeDto })
  async updateMe(
    @Req() request: Request & { identity?: RequestIdentity },
    @Body() input: UpdateProfileDto,
  ): Promise<ProfileEnvelopeDto> {
    if (!request.identity?.profile) throw new ForbiddenException();
    const data = await this.users.updateProfile(request.identity.authUserId, request.identity.profile.id, input);
    return { data };
  }
}
