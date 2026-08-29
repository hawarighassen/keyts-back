import { Module } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtConfigModule } from '../jwt-config.module.js';

@Module({
  imports: [JwtConfigModule],
  providers: [AuthService, PrismaService, JwtAuthGuard],
  controllers: [AuthController],
  exports: [AuthService, PrismaService, JwtAuthGuard],
})
export class AuthModule {}
