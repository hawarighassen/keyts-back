import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  BadRequestException,
  UploadedFile,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { PlatformService } from './platform.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import * as fs from 'fs';
import * as path from 'path';
import { createReadStream } from 'fs';

@Controller('platform')
@UseGuards(JwtAuthGuard)
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  private readonly uploadsDir = path.join(process.cwd(), 'uploads');

  private ensureUploadsDir() {
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  @Get('categories')
  async getCategories() {
    return this.platformService.findCategories();
  }

  @Get('categories/:id')
  async getCategory(@Param('id') id: string) {
    return this.platformService.findCategory(id);
  }

  @Post('categories')
  async createCategory(@Body() body: { name: string; slug: string; description?: string }) {
    if (!body.name || !body.slug) {
      throw new BadRequestException('name and slug are required');
    }
    return this.platformService.createCategory(body);
  }

  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) {
    return this.platformService.deleteCategory(id);
  }

  @Get('categories/:categoryId/projects')
  async getProjects(@Param('categoryId') categoryId: string) {
    return this.platformService.findProjectsByCategory(categoryId);
  }

  @Post('projects')
  async createProject(@Body() body: {
    name: string;
    description?: string;
    gitLink?: string;
    pdfName?: string;
    categoryId: string;
  }) {
    if (!body.name || !body.categoryId) {
      throw new BadRequestException('name and categoryId are required');
    }
    return this.platformService.createProject(body);
  }

  @Delete('projects/:id')
  async deleteProject(@Param('id') id: string) {
    return this.platformService.deleteProject(id);
  }

  @Post('upload-pdf')
  async uploadPdf(@UploadedFile() file: any) {
    this.ensureUploadsDir();

    if (!file || !file.originalname.toLowerCase().endsWith('.pdf')) {
      throw new BadRequestException('Please upload a valid PDF file');
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('File too large (max 10 MB)');
    }

    const filename = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const destPath = path.join(this.uploadsDir, filename);

    fs.writeFileSync(destPath, file.buffer);

    return {
      pdfName: filename,
      pdfUrl: `/api/platform/uploads/${filename}`,
      originalName: file.originalname,
    };
  }

  @Get('uploads/:filename')
  async getUpload(@Param('filename') filename: string, @Res() res: any) {
    const filePath = path.join(this.uploadsDir, filename);
    if (!fs.existsSync(filePath)) {
      throw new BadRequestException('File not found');
    }
    const stream = createReadStream(filePath);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    return new StreamableFile(stream);
  }
}
