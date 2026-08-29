import { Module } from '@nestjs/common';
import { RoboticsController } from './robotics.controller.js';
import { RoboticsService } from './robotics.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Module({
  controllers: [RoboticsController],
  providers: [RoboticsService, PrismaService],
})
export class RoboticsModule {}
