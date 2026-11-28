import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { AdminGetProjectQuery, AdminListProjectsQuery, GetProjectQuery, ListProjectsQuery } from './project.queries.js';
import { projectCardInclude, projectDetailInclude, quarterKey, toCard, unitStats } from './project.views.js';

@QueryHandler(ListProjectsQuery)
export class ListProjectsHandler implements IQueryHandler<ListProjectsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ filters: f }: ListProjectsQuery) {
    const rows = await this.prisma.project.findMany({
      where: { status: { not: 'draft' }, ...(f.city && { city: { slug: f.city } }) },
      include: projectCardInclude,
    });
    const cards = rows.map(toCard);
    const by = {
      delivery: (a: (typeof cards)[number], b: (typeof cards)[number]) => quarterKey(a.deliveryQuarter) - quarterKey(b.deliveryQuarter),
      price_asc: (a: (typeof cards)[number], b: (typeof cards)[number]) => (a.stats.fromPriceEur ?? Infinity) - (b.stats.fromPriceEur ?? Infinity),
      progress: (a: (typeof cards)[number], b: (typeof cards)[number]) => b.progressPct - a.progressPct,
    }[f.sort];
    return cards.sort(by);
  }
}

@QueryHandler(GetProjectQuery)
export class GetProjectHandler implements IQueryHandler<GetProjectQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ slug }: GetProjectQuery) {
    const row = await this.prisma.project.findFirst({ where: { slug, status: { not: 'draft' } }, include: projectDetailInclude });
    if (!row) throw new NotFoundException('Project not found');
    return { ...row, stats: unitStats(row.units) };
  }
}

@QueryHandler(AdminListProjectsQuery)
export class AdminListProjectsHandler implements IQueryHandler<AdminListProjectsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute() {
    const rows = await this.prisma.project.findMany({ include: projectCardInclude, orderBy: { updatedAt: 'desc' } });
    return rows.map(toCard);
  }
}

@QueryHandler(AdminGetProjectQuery)
export class AdminGetProjectHandler implements IQueryHandler<AdminGetProjectQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ id }: AdminGetProjectQuery) {
    const row = await this.prisma.project.findUnique({ where: { id }, include: projectDetailInclude });
    if (!row) throw new NotFoundException('Project not found');
    return { ...row, stats: unitStats(row.units) };
  }
}
