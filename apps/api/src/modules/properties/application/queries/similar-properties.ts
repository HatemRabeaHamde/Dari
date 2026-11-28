import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { approximateLocation, propertyViewInclude, type PropertyView } from './property.view.js';
import { PRICE_BAND, pickSimilar } from './similarity.js';

/**
 * "Keep looking" for a property page.
 * `similar`: homes like the opened one (kind, budget, place, size), best first; may be empty.
 * `others`: other homes the team puts forward (featured order), filling up to `limit` so the page
 * always has something to show when there are few or no real matches.
 */
export interface SimilarPropertiesView {
  similar: PropertyView[];
  others: PropertyView[];
}

export class SimilarPropertiesQuery extends Query<SimilarPropertiesView> {
  constructor(
    readonly ref: string,
    readonly limit = 3,
  ) {
    super();
  }
}

const CANDIDATES = 60;

@QueryHandler(SimilarPropertiesQuery)
export class SimilarPropertiesHandler implements IQueryHandler<SimilarPropertiesQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ ref, limit }: SimilarPropertiesQuery): Promise<SimilarPropertiesView> {
    const base = await this.prisma.property.findFirst({ where: { ref, status: 'online' } });
    if (!base) throw new NotFoundException('Property not found');

    // Narrow in SQL to anything that could score (same kind, same city or same budget), rank in code.
    const online: Prisma.PropertyWhereInput = { status: 'online', id: { not: base.id } };
    const candidates = await this.prisma.property.findMany({
      where: {
        ...online,
        OR: [
          { type: base.type },
          { cityId: base.cityId },
          { priceEur: { gte: Math.floor(base.priceEur * (1 - PRICE_BAND)), lte: Math.ceil(base.priceEur * (1 + PRICE_BAND)) } },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: CANDIDATES,
      include: propertyViewInclude,
    });

    const similar = pickSimilar(base, candidates, limit);
    const missing = limit - similar.length;
    const others = missing
      ? await this.prisma.property.findMany({
          where: { ...online, id: { notIn: [base.id, ...similar.map((s) => s.id)] } },
          orderBy: [{ featuredRank: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }, { id: 'desc' }],
          take: missing,
          include: propertyViewInclude,
        })
      : [];
    return { similar: similar.map(approximateLocation), others: others.map(approximateLocation) };
  }
}
