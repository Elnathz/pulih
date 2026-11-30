import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EducationController } from './education.controller.js';
import { EducationService } from './education.service.js';
import { EditorialController } from './editorial.controller.js';
import { EditorialService } from './editorial.service.js';

@Module({
  imports: [AuthModule],
  controllers: [EducationController, EditorialController],
  providers: [EducationService, EditorialService],
})
export class EducationModule {}
