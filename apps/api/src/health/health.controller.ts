import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { HealthService, type HealthStatus } from './health.service.js';
import { Public } from '../modules/auth/auth.decorators.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @Public()
  @ApiOkResponse({ description: 'Liveness only, never touches the database.' })
  getHealth(): { data: HealthStatus } {
    return { data: this.healthService.check() };
  }
}
