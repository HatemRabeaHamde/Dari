import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { AdminListLeadsQuery } from './admin-list-leads.query.js';

@QueryHandler(AdminListLeadsQuery)
export class AdminListLeadsHandler implements IQueryHandler<AdminListLeadsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ filters: f }: AdminListLeadsQuery) {
    const where: Prisma.LeadWhereInput = { ...(f.kind && { kind: f.kind }), ...(f.status && { status: f.status }) };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.lead.count({ where }),
      this.prisma.lead.findMany({ where, orderBy: { createdAt: 'desc' }, take: f.pageSize, skip: (f.page - 1) * f.pageSize }),
    ]);
    return { items, total, page: f.page, pageSize: f.pageSize };
  }
}
