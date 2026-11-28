import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { Viewing } from '../domain/viewing.js';
import { ListingLookup, OpenViewingExistsError, ViewingRepository } from '../domain/viewing.repository.js';

const OPEN = ['requested', 'confirmed'] as const;

@Injectable()
export class PrismaViewingRepository extends ViewingRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async save(viewing: Viewing) {
    const s = viewing.toSnapshot();
    const data = { advisorId: s.advisorId, status: s.status, scheduledAt: s.scheduledAt, cancelReason: s.cancelReason };
    try {
      await this.prisma.viewing.upsert({
        where: { id: s.id },
        create: { ...data, id: s.id, clientId: s.clientId, propertyId: s.propertyId, contactPhone: s.contactPhone, note: s.note, createdAt: s.createdAt },
        update: data,
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new OpenViewingExistsError();
      throw e;
    }
  }

  async findById(id: string) {
    const row = await this.prisma.viewing.findUnique({ where: { id } });
    return row && Viewing.restore(row);
  }

  async findOpen(clientId: string, propertyId: string) {
    const row = await this.prisma.viewing.findFirst({ where: { clientId, propertyId, status: { in: [...OPEN] } } });
    return row && Viewing.restore(row);
  }
}

@Injectable()
export class PrismaListingLookup extends ListingLookup {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByRef(ref: string) {
    const row = await this.prisma.property.findUnique({ where: { ref }, select: { id: true, status: true } });
    return row && { id: row.id, online: row.status === 'online' };
  }
}
