import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/auth.decorators.js';
import {
  KaryaJobEnvelopeDto,
  KaryaJobListEnvelopeDto,
  KaryaJobsQueryDto,
  SkillListEnvelopeDto,
} from './karya.dto.js';
import { KaryaService } from './karya.service.js';

@ApiTags('karya')
@ApiBearerAuth()
@Controller('karya')
export class KaryaController {
  constructor(private readonly karya: KaryaService) {}

  @Get('skills')
  @Roles('USER', 'PARTNER', 'ADMIN')
  @ApiOkResponse({ type: SkillListEnvelopeDto })
  async listSkills(): Promise<SkillListEnvelopeDto> {
    return { data: await this.karya.listSkills() };
  }

  @Get('jobs')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaJobListEnvelopeDto })
  listOpenJobs(
    @Query() query: KaryaJobsQueryDto,
  ): Promise<KaryaJobListEnvelopeDto> {
    return this.karya.listOpenJobs(query);
  }

  @Get('jobs/:id')
  @Roles('USER')
  @ApiOkResponse({ type: KaryaJobEnvelopeDto })
  async getOpenJob(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<KaryaJobEnvelopeDto> {
    return { data: await this.karya.getOpenJob(id) };
  }
}
