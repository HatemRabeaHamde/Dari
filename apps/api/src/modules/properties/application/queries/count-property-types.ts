import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { PROPERTY_TYPES } from '@dari/shared';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';

type Counts = Record<(typeof PROPERTY_TYPES)[number], number>;

export class CountPropertyTypes extends Query<Counts> {}

@QueryHandler(CountPropertyTypes)
export class CountPropertyTypesHandler implements IQueryHandler<CountPropertyTypes> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(): Promise<Counts> {
    const rows = await this.prisma.property.groupBy({
      by: ['type'],
      where: { status: 'online' },
      _count: { _all: true },
    });
    const counts = new Map(rows.map((row) => [row.type, row._count._all]));
    return Object.fromEntries(PROPERTY_TYPES.map((type) => [type, counts.get(type) ?? 0])) as Counts;
  }
}

export class SummarizePropertyTypes extends Query<Record<keyof Counts, { count: number; photo: string | null }>> {}

@QueryHandler(SummarizePropertyTypes)
export class SummarizePropertyTypesHandler implements IQueryHandler<SummarizePropertyTypes> {
  constructor(private readonly prisma: PrismaService) {}

  async execute() {
    const rows = await this.prisma.$queryRaw<{ type: keyof Counts; count: number; photo: string | null }[]>`
      WITH counts AS (
        SELECT "type", COUNT(*)::integer AS count
        FROM "Property"
        WHERE "status" = 'online'
        GROUP BY "type"
      )
      SELECT counts."type", counts.count, cover.url AS photo
      FROM counts
      LEFT JOIN LATERAL (
        SELECT media."url"
        FROM "Property" AS property
        JOIN "PropertyMedia" AS media ON media."propertyId" = property."id"
        WHERE property."status" = 'online' AND property."type" = counts."type" AND media."kind" = 'image'
        ORDER BY property."featuredRank" NULLS LAST, property."createdAt" DESC, property."id" DESC, media."position", media."id"
        LIMIT 1
      ) AS cover ON true
    `;
    const byType = new Map(rows.map(({ type, count, photo }) => [type, { count, photo }]));
    return Object.fromEntries(
      PROPERTY_TYPES.map((type) => [type, byType.get(type) ?? { count: 0, photo: null }]),
    ) as Record<keyof Counts, { count: number; photo: string | null }>;
  }
}
