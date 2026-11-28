import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { ListPropertiesQuery } from './list-properties.query.js';
import { approximateLocation, propertyViewInclude } from './property.view.js';

const ORDER: Record<ListPropertiesQuery['filters']['sort'], Prisma.PropertyOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  featured: [{ featuredRank: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'desc' }],
  hero: [{ heroRank: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'desc' }],
  price_asc: [{ priceEur: 'asc' }, { id: 'asc' }],
  price_desc: [{ priceEur: 'desc' }, { id: 'desc' }],
};

@QueryHandler(ListPropertiesQuery)
export class ListPropertiesHandler implements IQueryHandler<ListPropertiesQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ filters: f }: ListPropertiesQuery) {
    const where: Prisma.PropertyWhereInput = {
      status: 'online',
      ...(f.city && { city: { slug: f.city } }),
      ...(f.type && { type: f.type }),
      ...(f.beds && { beds: { gte: f.beds } }),
      ...((f.minPrice !== undefined || f.maxPrice !== undefined) && { priceEur: { gte: f.minPrice, lte: f.maxPrice } }),
      ...(f.bbox && { lat: { gte: f.bbox.south, lte: f.bbox.north }, lng: { gte: f.bbox.west, lte: f.bbox.east } }),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.property.count({ where }),
      this.prisma.property.findMany({
        where,
        orderBy: ORDER[f.sort],
        take: f.pageSize,
        skip: (f.page - 1) * f.pageSize,
        include: propertyViewInclude,
      }),
    ]);
    return { items: items.map(approximateLocation), total, page: f.page, pageSize: f.pageSize };
  }
}
