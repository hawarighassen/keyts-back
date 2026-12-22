import { Controller, Get, Post, Body, Param, UseGuards, NotFoundException } from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { SuperAdminGuard } from '../auth/super-admin.guard.js';
import { AddAdminDto } from './dto/add-admin.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async listAdmins() {
    return this.adminService.findAll();
  }

  @Get(':id')
  async getAdmin(@Param('id') id: string) {
    const admin = await this.adminService.findOne(id);
    if (!admin) {
      throw new NotFoundException('Admin not found');
    }
    return admin;
  }

  @Post('add')
  @UseGuards(SuperAdminGuard)
  async addAdmin(@Body() dto: AddAdminDto) {
    return this.adminService.addAdmin(dto);
  }
}
