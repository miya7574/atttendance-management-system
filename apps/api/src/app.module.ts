import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { AttendanceModule } from './attendance/attendance.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { RequestModule } from './requests/request.module';
import { OrganizationModule } from './organization/organization.module';
import { ReportModule } from './reports/report.module';
import { StorageModule } from './storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    AttendanceModule,
    RequestModule,
    OrganizationModule,
    ReportModule,
    StorageModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
