import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { ViewingDto, ViewingStatus } from '@dari/shared';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';

// Read side: straight from Prisma into the shape the site shows (CQRS).
const include = {
  advisor: { select: { name: true } },
  property: {
    select: {
      ref: true, title: true, priceEur: true, city: { select: { name: true } },
      media: { where: { kind: 'image' }, orderBy: { position: 'asc' }, take: 1, select: { url: true } },
    },
  },
} satisfies Prisma.ViewingInclude;
type Row = Prisma.ViewingGetPayload<{ include: typeof include }>;

function toDto(row: Row): ViewingDto {
  return {
    id: row.id,
    status: row.status,
    scheduledAt: row.scheduledAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    advisor: row.advisor?.name ? { name: row.advisor.name } : null,
    property: {
      ref: row.property.ref,
      title: row.property.title as Record<string, string>,
      city: row.property.city.name as Record<string, string>,
      photo: row.property.media[0]?.url ?? null,
      priceEur: row.property.priceEur,
    },
  };
}

/** One of the client's own viewings (the booking confirmation). Another client's id is a 404, never a 403. */
export class GetMyViewingQuery extends Query<ViewingDto> {
  constructor(readonly clientId: string, readonly id: string) {
    super();
  }
}

/** The client's viewings, newest first (profile and the header bell). */
export class ListMyViewingsQuery extends Query<ViewingDto[]> {
  constructor(readonly clientId: string) {
    super();
  }
}

export interface AdminViewingDto extends ViewingDto {
  client: { name: string | null; email: string | null };
  contactPhone: string;
  note: string | null;
  cancelReason: string | null;
}

export class AdminListViewingsQuery extends Query<AdminViewingDto[]> {
  constructor(readonly status?: ViewingStatus) {
    super();
  }
}

@QueryHandler(GetMyViewingQuery)
export class GetMyViewingHandler implements IQueryHandler<GetMyViewingQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ clientId, id }: GetMyViewingQuery) {
    const row = await this.prisma.viewing.findFirst({ where: { id, clientId }, include });
    if (!row) throw new NotFoundException('Viewing not found');
    return toDto(row);
  }
}

@QueryHandler(ListMyViewingsQuery)
export class ListMyViewingsHandler implements IQueryHandler<ListMyViewingsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ clientId }: ListMyViewingsQuery) {
    const rows = await this.prisma.viewing.findMany({ where: { clientId }, include, orderBy: { createdAt: 'desc' }, take: 50 });
    return rows.map(toDto);
  }
}

@QueryHandler(AdminListViewingsQuery)
export class AdminListViewingsHandler implements IQueryHandler<AdminListViewingsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ status }: AdminListViewingsQuery) {
    const rows = await this.prisma.viewing.findMany({
      where: status ? { status } : {},
      include: { ...include, client: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return rows.map((row) => ({
      ...toDto(row),
      client: row.client,
      contactPhone: row.contactPhone,
      note: row.note,
      cancelReason: row.cancelReason,
    }));
  }
}
