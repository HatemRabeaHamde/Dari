import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { AdminGetPropertyQuery, AdminListPropertiesQuery } from './admin-list-properties.query.js';
import { propertyViewInclude } from './property.view.js';

@QueryHandler(AdminListPropertiesQuery)
export class AdminListPropertiesHandler implements IQueryHandler<AdminListPropertiesQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ filters: f }: AdminListPropertiesQuery) {
    const where: Prisma.PropertyWhereInput = {
      ...(f.status && { status: f.status }),
      ...(f.q && {
        OR: [
          { ref: { contains: f.q, mode: 'insensitive' } },
          { title: { path: ['en'], string_contains: f.q, mode: 'insensitive' } },
          { city: { slug: { contains: f.q.toLowerCase() } } },
        ],
      }),
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.property.count({ where }),
      this.prisma.property.findMany({ where, orderBy: { updatedAt: 'desc' }, take: f.pageSize, skip: (f.page - 1) * f.pageSize, include: propertyViewInclude }),
    ]);
    return { items, total, page: f.page, pageSize: f.pageSize };
  }
}

@QueryHandler(AdminGetPropertyQuery)
export class AdminGetPropertyHandler implements IQueryHandler<AdminGetPropertyQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ id }: AdminGetPropertyQuery) {
    const property = await this.prisma.property.findUnique({ where: { id }, include: propertyViewInclude });
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }
}
