import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { InterventionController } from './intervention.controller.js';
import { InterventionService } from './intervention.service.js';

@Module({
  imports: [AuthModule],
  controllers: [InterventionController],
  providers: [InterventionService],
  exports: [InterventionService],
})
export class InterventionModule {}
