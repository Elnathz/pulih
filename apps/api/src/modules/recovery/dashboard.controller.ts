import { Controller, ForbiddenException, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Roles } from '../auth/auth.decorators.js';
import type { RequestIdentity } from '../auth/auth.service.js';
import {
  DashboardEnvelopeDto,
  DashboardQueryDto,
} from './dashboard.dto.js';
import { DashboardService } from './dashboard.service.js';

type DashboardRequest = Request & {
  identity?: RequestIdentity;
};

@ApiTags('dashboard')
@ApiBearerAuth()
@Roles('USER')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  @ApiOkResponse({ type: DashboardEnvelopeDto })
  async summary(
    @Req() request: DashboardRequest,
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardEnvelopeDto> {
    const profile = request.identity?.profile;
    if (!profile) throw new ForbiddenException();
    return {
      data: await this.dashboard.getDashboard(
        profile.id,
        profile.timezone,
        query.windowDays,
        Boolean(profile.hideStreak),
      ),
    };
  }
}
