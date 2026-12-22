import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { AdminService } from './admin.service.js';
import { JwtAuthGuard, type AuthenticatedUser } from '../auth/jwt-auth.guard.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { SuperAdminGuard } from '../auth/super-admin.guard.js';
import { AddAdminDto } from './dto/add-admin.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  async listAdmins() {
    return this.adminService.findAll();
  }

  @Patch('profile')
  async updateProfile(
    @Req() req: { user: AuthenticatedUser },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.adminService.updateProfile(req.user.sub, dto);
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

  @Delete(':id')
  @UseGuards(SuperAdminGuard)
  async deleteAdmin(
    @Param('id') id: string,
    @Req() req: { user: AuthenticatedUser },
  ) {
    return this.adminService.deleteAdmin(id, req.user.sub);
  }
}
