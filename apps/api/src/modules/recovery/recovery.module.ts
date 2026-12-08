import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';
import { RecoveryController } from './recovery.controller.js';
import { RecoveryService } from './recovery.service.js';

@Module({
  imports: [AuthModule],
  controllers: [RecoveryController, DashboardController],
  providers: [RecoveryService, DashboardService],
})
export class RecoveryModule {}
