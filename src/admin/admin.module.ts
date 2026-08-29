import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtConfigModule } from '../jwt-config.module.js';
import { SuperAdminGuard } from '../auth/super-admin.guard.js';

@Module({
  imports: [JwtConfigModule],
  controllers: [AdminController],
  providers: [AdminService, PrismaService, SuperAdminGuard],
  exports: [AdminService],
})
export class AdminModule {}
