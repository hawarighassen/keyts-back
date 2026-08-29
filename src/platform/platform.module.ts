import { Module } from '@nestjs/common';
import { JwtConfigModule } from '../jwt-config.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PlatformService } from './platform.service.js';
import { PlatformController } from './platform.controller.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Module({
  imports: [JwtConfigModule],
  controllers: [PlatformController],
  providers: [PlatformService, PrismaService, JwtAuthGuard],
})
export class PlatformModule {}
