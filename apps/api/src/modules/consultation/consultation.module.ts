import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ConsultationController } from './consultation.controller.js';
import { ConsultationService } from './consultation.service.js';

@Module({
  imports: [AuthModule],
  controllers: [ConsultationController],
  providers: [ConsultationService],
  exports: [ConsultationService],
})
export class ConsultationModule {}
