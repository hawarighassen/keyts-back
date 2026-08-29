import { Module } from '@nestjs/common';
import { WorkshopsController } from './workshops.controller.js';
import { WorkshopsService } from './workshops.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Module({
  controllers: [WorkshopsController],
  providers: [WorkshopsService, PrismaService],
  exports: [WorkshopsService],
})
export class WorkshopsModule {}
