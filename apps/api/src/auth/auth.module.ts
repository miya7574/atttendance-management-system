import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthRepository } from './auth.repository';
import { AuthController } from './auth.controller';
import { RolesGuard } from './roles.guard';
import { SupabaseJwtGuard } from './supabase-jwt.guard';
import { SupabaseJwtService } from './supabase-jwt.service';

@Module({
  controllers: [AuthController],
  providers: [
    AuthRepository,
    SupabaseJwtService,
    { provide: APP_GUARD, useClass: SupabaseJwtGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
