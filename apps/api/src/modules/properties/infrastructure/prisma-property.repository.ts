import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { Price } from '../../../shared/domain/price.js';
import { Property, type Localized, type Media } from '../domain/property.js';
import { PropertyRepository } from '../domain/property.repository.js';

const FIRST_REF = 2041;

@Injectable()
export class PrismaPropertyRepository extends PropertyRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string, db: Pick<Prisma.TransactionClient, 'property'> = this.prisma) {
    const row = await db.property.findUnique({ where: { id }, include: { media: { orderBy: { position: 'asc' } } } });
    if (!row) return null;
    return Property.restore({
      id: row.id,
      ref: row.ref,
      type: row.type,
      status: row.status,
      cityId: row.cityId,
      district: row.district,
      title: row.title as Localized,
      description: row.description as Localized,
      price: Price.eur(row.priceEur),
      beds: row.beds,
      baths: row.baths,
      areaM2: row.areaM2,
      plotM2: row.plotM2,
      features: row.features,
      lat: row.lat,
      lng: row.lng,
      builtYear: row.builtYear,
      locationNote: row.locationNote as Localized | null,
      media: row.media.map((m) => ({ id: m.id, kind: m.kind === 'video' ? 'video' : 'image', url: m.url, key: m.key ?? undefined, posterUrl: m.posterUrl ?? undefined })),
      createdAt: row.createdAt,
    });
  }

  async save(property: Property) {
    const { price, id, createdAt, media, ...rest } = property.toSnapshot();
    const data = {
      ...rest,
      title: rest.title as Prisma.InputJsonValue,
      description: rest.description as Prisma.InputJsonValue,
      locationNote: (rest.locationNote ?? undefined) as Prisma.InputJsonValue | undefined,
      priceEur: price.eur,
    };
    await this.prisma.property.upsert({ where: { id }, create: { id, createdAt, ...data, media: {
      createMany: { data: media.map(({ id: mediaId, ...m }, position) => ({ ...m, id: mediaId, position })) },
    } }, update: data });
  }

  private changeMedia(id: string, change: (tx: Prisma.TransactionClient, property: Property) => Promise<Media>) {
    return this.prisma.$transaction(async (tx) => {
      // Serialize edits to a listing's media so concurrent uploads cannot overtake the limits or share a position.
      await tx.$queryRaw`SELECT "id" FROM "Property" WHERE "id" = ${id} FOR UPDATE`;
      const property = await this.findById(id, tx);
      if (!property) throw new NotFoundException('Property not found');
      return change(tx, property);
    });
  }

  addMedia(id: string, input: Omit<Media, 'id'>) {
    return this.changeMedia(id, async (tx, property) => {
      const media = property.addMedia(input);
      const last = await tx.propertyMedia.findFirst({ where: { propertyId: id }, orderBy: { position: 'desc' }, select: { position: true } });
      await tx.propertyMedia.create({
        data: { id: media.id, kind: media.kind, url: media.url, key: media.key ?? null, posterUrl: media.posterUrl ?? null, propertyId: id, position: (last?.position ?? -1) + 1 },
      });
      return media;
    });
  }

  removeMedia(id: string, mediaId: string) {
    return this.changeMedia(id, async (tx, property) => {
      const media = property.removeMedia(mediaId);
      await tx.propertyMedia.delete({ where: { id: mediaId } });
      return media;
    });
  }

  async delete(id: string) {
    await this.prisma.property.delete({ where: { id } });
  }

  async nextRef() {
    const refs = await this.prisma.property.findMany({ select: { ref: true } });
    const max = refs.reduce((m, { ref }) => Math.max(m, Number(ref.replace(/\D/g, '')) || 0), FIRST_REF - 1);
    return `DR-${max + 1}`;
  }
}
