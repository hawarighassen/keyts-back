import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PlatformService {
  constructor(private readonly prisma: PrismaService) {}

  async findCategories() {
    return this.prisma.category.findMany({
      include: {
        _count: { select: { projects: true } },
      },
      orderBy: { order: 'asc' },
    });
  }

  async findCategory(id: string) {
    return this.prisma.category.findUnique({
      where: { id },
      include: {
        projects: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async createCategory(data: { name: string; slug: string; description?: string }) {
    const existing = await this.prisma.category.findUnique({ where: { slug: data.slug } });
    if (existing) {
      throw new BadRequestException('A category with this slug already exists');
    }
    return this.prisma.category.create({ data });
  }

  async deleteCategory(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new BadRequestException('Category not found');
    }
    await this.prisma.category.delete({ where: { id } });
    return { deleted: category.slug };
  }

  async findProjectsByCategory(categoryId: string) {
    const category = await this.prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      throw new BadRequestException('Category not found');
    }
    return this.prisma.project.findMany({
      where: { categoryId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProject(data: {
    name: string;
    description?: string;
    gitLink?: string;
    pdfName?: string;
    categoryId: string;
  }) {
    const category = await this.prisma.category.findUnique({ where: { id: data.categoryId } });
    if (!category) {
      throw new BadRequestException('Category not found');
    }
    return this.prisma.project.create({ data });
  }

  async deleteProject(id: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) {
      throw new BadRequestException('Project not found');
    }
    await this.prisma.project.delete({ where: { id } });
    return { deleted: project.name };
  }
}
