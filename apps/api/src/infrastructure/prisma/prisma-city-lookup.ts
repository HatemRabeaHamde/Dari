import { Injectable } from '@nestjs/common';
import { CityLookup } from '../../shared/domain/city-lookup.js';
import { PrismaService } from './prisma.service.js';

@Injectable()
export class PrismaCityLookup extends CityLookup {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async idForSlug(slug: string) {
    return (await this.prisma.city.findUnique({ where: { slug }, select: { id: true } }))?.id ?? null;
  }
}
