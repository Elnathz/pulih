import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminKaryaController } from './admin-karya.controller.js';
import { KaryaController } from './karya.controller.js';
import { KaryaService } from './karya.service.js';
import { PartnerController } from './partner.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [KaryaController, PartnerController, AdminKaryaController],
  providers: [KaryaService],
  exports: [KaryaService],
})
export class KaryaModule {}
