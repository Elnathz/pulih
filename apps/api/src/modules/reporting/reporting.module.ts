import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { KaryaModule } from '../karya/karya.module.js';
import { ModerationReportingController } from './moderation-reporting.controller.js';
import { ReportingController } from './reporting.controller.js';
import { ReportingService } from './reporting.service.js';

@Module({
  imports: [AuthModule, KaryaModule],
  controllers: [ReportingController, ModerationReportingController],
  providers: [ReportingService],
  exports: [ReportingService],
})
export class ReportingModule {}
