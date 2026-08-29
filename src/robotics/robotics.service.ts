import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RoboticsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: string) {
    const where = status ? { status } : {};
    return this.prisma.roboticsProject.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const project = await this.prisma.roboticsProject.findUnique({ where: { id } });
    if (!project) throw new NotFoundException('Project not found');
    return project;
  }

  async create(data: {
    title: string;
    level: string;
    duration: string;
    description: string;
    category?: string;
    imageUrl?: string;
    learningObjectives?: string[];
    requiredComponents?: string[];
    skills?: string[];
    codeUrl?: string;
    instructionsUrl?: string;
    status?: 'draft' | 'published';
  }) {
    return this.prisma.roboticsProject.create({ data });
  }

  async update(id: string, data: {
    title?: string;
    level?: string;
    duration?: string;
    description?: string;
    category?: string;
    imageUrl?: string;
    learningObjectives?: string[];
    requiredComponents?: string[];
    skills?: string[];
    codeUrl?: string;
    instructionsUrl?: string;
    status?: 'draft' | 'published';
  }) {
    const existing = await this.prisma.roboticsProject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');
    return this.prisma.roboticsProject.update({ where: { id }, data });
  }

  async updateStatus(id: string, status: 'draft' | 'published') {
    const existing = await this.prisma.roboticsProject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');
    if (status !== 'draft' && status !== 'published') {
      throw new BadRequestException('status must be draft or published');
    }
    return this.prisma.roboticsProject.update({ where: { id }, data: { status } });
  }

  async delete(id: string) {
    const existing = await this.prisma.roboticsProject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Project not found');
    return this.prisma.roboticsProject.delete({ where: { id } });
  }
}
