import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { Reservation } from '../domain/reservation.js';
import { ReservationRepository, UnitLookup, UnitTakenError } from '../domain/reservation.repository.js';

const ACTIVE = new Set(['pending_deposit', 'deposit_paid']);

@Injectable()
export class PrismaReservationRepository extends ReservationRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async save(reservation: Reservation) {
    const s = reservation.toSnapshot();
    try {
      await this.prisma.$transaction(async (tx) => {
        const stored = await tx.reservation.findUnique({ where: { id: s.id }, select: { status: true } });
        if (!stored) {
          // Reserve: the conditional update is the lock. Two clients racing for one unit: only one row matches.
          const { count } = await tx.unit.updateMany({ where: { id: s.unitId, status: 'available' }, data: { status: 'reserved' } });
          if (!count) throw new UnitTakenError();
          await tx.reservation.create({ data: { ...s } });
          return;
        }
        await tx.reservation.update({
          where: { id: s.id },
          data: { status: s.status, depositPaidAt: s.depositPaidAt, cancelledAt: s.cancelledAt, cancelReason: s.cancelReason, advisorId: s.advisorId },
        });
        if (ACTIVE.has(stored.status) && s.status === 'cancelled') {
          await tx.unit.updateMany({ where: { id: s.unitId, status: 'reserved' }, data: { status: 'available' } });
        }
      });
    } catch (e) {
      // The partial unique index ("one active reservation per unit") is the second line of defence.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new UnitTakenError();
      throw e;
    }
  }

  async findById(id: string) {
    const row = await this.prisma.reservation.findUnique({ where: { id } });
    return row && Reservation.restore(row);
  }
}

@Injectable()
export class PrismaUnitLookup extends UnitLookup {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async find(projectSlug: string, unitCode: string) {
    const unit = await this.prisma.unit.findFirst({
      where: { code: unitCode, project: { slug: projectSlug, status: { not: 'draft' } } },
      select: { id: true, projectId: true, status: true, priceEur: true, project: { select: { status: true, depositPct: true } } },
    });
    return (
      unit && {
        id: unit.id,
        projectId: unit.projectId,
        status: unit.status,
        priceEur: unit.priceEur,
        projectSelling: unit.project.status === 'selling',
        depositPct: unit.project.depositPct,
      }
    );
  }
}
