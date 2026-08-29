import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWorkshopRequestDto } from './dto/create-workshop-request.dto.js';

@Injectable()
export class WorkshopsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(status?: string) {
    const where = status ? { status } : {};
    return this.prisma.workshopRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const req = await this.prisma.workshopRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException('Workshop request not found');
    return req;
  }

  async create(dto: CreateWorkshopRequestDto) {
    return this.prisma.workshopRequest.create({
      data: {
        contactName: dto.contactName,
        email: dto.email,
        phone: dto.phone,
        organizationType: dto.organizationType,
        interestedIn: dto.interestedIn,
        groupSizeAge: dto.groupSizeAge,
        preferredDate: dto.preferredDate,
        location: dto.location,
        notes: dto.notes,
        status: dto.status || 'pending',
      },
    });
  }

  async updateStatus(id: string, status: string) {
    const existing = await this.prisma.workshopRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Workshop request not found');
    return this.prisma.workshopRequest.update({
      where: { id },
      data: { status },
    });
  }

  async delete(id: string) {
    const existing = await this.prisma.workshopRequest.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Workshop request not found');
    return this.prisma.workshopRequest.delete({ where: { id } });
  }

  async getStats() {
    const [total, pending, contacted, completed] = await Promise.all([
      this.prisma.workshopRequest.count(),
      this.prisma.workshopRequest.count({ where: { status: 'pending' } }),
      this.prisma.workshopRequest.count({ where: { status: 'contacted' } }),
      this.prisma.workshopRequest.count({ where: { status: 'completed' } }),
    ]);

    return { total, pending, contacted, completed };
  }
}
