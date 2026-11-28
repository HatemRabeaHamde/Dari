import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { FREE_CANCELLATION_DAYS, type ReservationDto, type ReservationStatus } from '@dari/shared';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';

// Read side: straight from Prisma into the shape the site shows (CQRS).
const include = {
  advisor: { select: { name: true } },
  unit: { select: { code: true, bedrooms: true, sizeM2: true, floor: true } },
  project: {
    select: { slug: true, name: true, deliveryQuarter: true, photos: true, coverUrl: true, city: { select: { name: true } }, _count: { select: { paymentSteps: true } } },
  },
} satisfies Prisma.ReservationInclude;
type Row = Prisma.ReservationGetPayload<{ include: typeof include }>;

function toDto(row: Row): ReservationDto {
  const until = new Date(row.createdAt.getTime() + FREE_CANCELLATION_DAYS * 86_400_000);
  return {
    id: row.id,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    freeCancellationUntil: row.status === 'cancelled' ? null : until.toISOString(),
    priceEur: row.priceEur,
    depositEur: row.depositEur,
    depositPaidAt: row.depositPaidAt?.toISOString() ?? null,
    advisor: row.advisor?.name ? { name: row.advisor.name } : null,
    unit: row.unit,
    project: {
      slug: row.project.slug,
      name: row.project.name,
      city: row.project.city.name as Record<string, string>,
      deliveryQuarter: row.project.deliveryQuarter,
      photo: row.project.photos[0] ?? row.project.coverUrl,
      // Payments after the deposit (the reservation step is the deposit itself).
      paymentSteps: Math.max(0, row.project._count.paymentSteps - 1),
    },
  };
}

/** One of the client's reservations. Another client's id is a 404, never a 403. */
export class GetMyReservationQuery extends Query<ReservationDto> {
  constructor(readonly clientId: string, readonly id: string) {
    super();
  }
}

export class ListMyReservationsQuery extends Query<ReservationDto[]> {
  constructor(readonly clientId: string) {
    super();
  }
}

export interface AdminReservationDto extends ReservationDto {
  client: { name: string | null; email: string | null };
  contactPhone: string;
  cancelReason: string | null;
}

export class AdminListReservationsQuery extends Query<AdminReservationDto[]> {
  constructor(readonly status?: ReservationStatus) {
    super();
  }
}

@QueryHandler(GetMyReservationQuery)
export class GetMyReservationHandler implements IQueryHandler<GetMyReservationQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ clientId, id }: GetMyReservationQuery) {
    const row = await this.prisma.reservation.findFirst({ where: { id, clientId }, include });
    if (!row) throw new NotFoundException('Reservation not found');
    return toDto(row);
  }
}

@QueryHandler(ListMyReservationsQuery)
export class ListMyReservationsHandler implements IQueryHandler<ListMyReservationsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ clientId }: ListMyReservationsQuery) {
    const rows = await this.prisma.reservation.findMany({ where: { clientId }, include, orderBy: { createdAt: 'desc' }, take: 50 });
    return rows.map(toDto);
  }
}

@QueryHandler(AdminListReservationsQuery)
export class AdminListReservationsHandler implements IQueryHandler<AdminListReservationsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ status }: AdminListReservationsQuery) {
    const rows = await this.prisma.reservation.findMany({
      where: status ? { status } : {},
      include: { ...include, client: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return rows.map((row) => ({ ...toDto(row), client: row.client, contactPhone: row.contactPhone, cancelReason: row.cancelReason }));
  }
}
