import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { ListCitiesQuery } from './list-cities.query.js';

@QueryHandler(ListCitiesQuery)
export class ListCitiesHandler implements IQueryHandler<ListCitiesQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute() {
    return this.prisma.city.findMany({ orderBy: { slug: 'asc' } });
  }
}
