import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PrismaService } from '../database/prisma.service.js';
import { AuthGuard } from './auth-guard.js';
import { AuthRuntime } from './auth-runtime.js';
import { AuthService } from './auth.service.js';

@Module({
  providers: [PrismaService, AuthRuntime, AuthService, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [PrismaService, AuthService],
})
export class AuthModule {}
