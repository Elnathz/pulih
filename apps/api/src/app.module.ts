import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ConsentModule } from './modules/consent/consent.module.js';

@Module({
  imports: [HealthModule, AuthModule, UsersModule, ConsentModule],
})
export class AppModule {}
