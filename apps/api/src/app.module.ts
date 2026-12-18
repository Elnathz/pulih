import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ConsentModule } from './modules/consent/consent.module.js';
import { CommunityModule } from './modules/community/community.module.js';
import { ConsultationModule } from './modules/consultation/consultation.module.js';
import { EducationModule } from './modules/education/education.module.js';
import { FinanceModule } from './modules/finance/finance.module.js';
import { InterventionModule } from './modules/intervention/intervention.module.js';
import { KaryaModule } from './modules/karya/karya.module.js';
import { MessagingModule } from './modules/messaging/messaging.module.js';
import { ModerationModule } from './modules/moderation/moderation.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { RecoveryModule } from './modules/recovery/recovery.module.js';
import { ReportingModule } from './modules/reporting/reporting.module.js';
import { ScreeningModule } from './modules/screening/screening.module.js';

@Module({
  imports: [
    HealthModule,
    AuthModule,
    UsersModule,
    ConsentModule,
    EducationModule,
    RecoveryModule,
    InterventionModule,
    ScreeningModule,
    CommunityModule,
    ModerationModule,
    KaryaModule,
    FinanceModule,
    ReportingModule,
    ConsultationModule,
    MessagingModule,
    NotificationsModule,
  ],
})
export class AppModule {}
