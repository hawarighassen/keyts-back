import './env.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { AdminModule } from './admin/admin.module.js';
import { PlatformModule } from './platform/platform.module.js';
import { RoboticsModule } from './robotics/robotics.module.js';
import { WorkshopsModule } from './workshops/workshops.module.js';
import { PrismaService } from './prisma/prisma.service.js';

@Module({
  imports: [AuthModule, AdminModule, PlatformModule, RoboticsModule, WorkshopsModule],
  controllers: [AppController],
  providers: [AppService, PrismaService],
})
export class AppModule {}
