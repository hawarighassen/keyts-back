import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { WorkshopsService } from './workshops.service.js';
import { CreateWorkshopRequestDto } from './dto/create-workshop-request.dto.js';
import { UpdateWorkshopStatusDto } from './dto/update-workshop-status.dto.js';

@Controller(['workshop-requests', 'api/workshop-requests'])
export class WorkshopsController {
  constructor(private readonly workshopsService: WorkshopsService) {}

  @Get()
  async findAll(@Query('status') status?: string) {
    return this.workshopsService.findAll(status || undefined);
  }

  @Get('stats')
  async getStats() {
    return this.workshopsService.getStats();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.workshopsService.findOne(id);
  }

  @Post()
  async create(@Body() dto: CreateWorkshopRequestDto) {
    if (!dto.contactName || !dto.email || !dto.groupSizeAge) {
      throw new BadRequestException('Contact name, email, and group size/age are required');
    }
    if (!dto.interestedIn || !Array.isArray(dto.interestedIn) || dto.interestedIn.length === 0) {
      throw new BadRequestException('Please select at least one program you are interested in');
    }
    return this.workshopsService.create(dto);
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body() dto: UpdateWorkshopStatusDto) {
    return this.workshopsService.updateStatus(id, dto.status);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.workshopsService.delete(id);
  }
}
