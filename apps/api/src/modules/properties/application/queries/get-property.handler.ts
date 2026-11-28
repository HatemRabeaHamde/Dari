import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { GetPropertyQuery } from './get-property.query.js';
import { approximateLocation, propertyViewInclude } from './property.view.js';

@QueryHandler(GetPropertyQuery)
export class GetPropertyHandler implements IQueryHandler<GetPropertyQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute({ ref }: GetPropertyQuery) {
    const property = await this.prisma.property.findFirst({ where: { ref, status: 'online' }, include: propertyViewInclude });
    if (!property) throw new NotFoundException('Property not found');
    return approximateLocation(property);
  }
}
