import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { RoboticsService } from './robotics.service.js';
import { CreateRoboticsProjectDto } from './dto/create-robotics-project.dto.js';
import { UpdateRoboticsProjectDto } from './dto/update-robotics-project.dto.js';
import { UpdateProjectStatusDto } from './dto/update-project-status.dto.js';
import { BadRequestException } from '@nestjs/common';

@Controller(['robotics-projects', 'api/robotics-projects'])
export class RoboticsController {
  constructor(private readonly roboticsService: RoboticsService) {}

  @Get()
  async findAll(@Query('status') status?: string) {
    if (status && status !== 'published' && status !== 'draft') {
      throw new BadRequestException('status must be published or draft');
    }
    return this.roboticsService.findAll(status || undefined);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.roboticsService.findOne(id);
  }

  @Post()
  async create(@Body() dto: CreateRoboticsProjectDto) {
    if (!dto.title || !dto.level || !dto.duration || !dto.description) {
      throw new BadRequestException('title, level, duration, and description are required');
    }
    if (!dto.learningObjectives || !Array.isArray(dto.learningObjectives)) {
      throw new BadRequestException('learningObjectives must be an array');
    }
    if (!dto.requiredComponents || !Array.isArray(dto.requiredComponents)) {
      throw new BadRequestException('requiredComponents must be an array');
    }
    if (!dto.skills || !Array.isArray(dto.skills)) {
      throw new BadRequestException('skills must be an array');
    }
    if (dto.status && dto.status !== 'draft' && dto.status !== 'published') {
      throw new BadRequestException('status must be draft or published');
    }
    return this.roboticsService.create(dto);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateRoboticsProjectDto) {
    return this.roboticsService.update(id, dto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.roboticsService.delete(id);
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateProjectStatusDto) {
    return this.roboticsService.updateStatus(id, dto.status);
  }
}
