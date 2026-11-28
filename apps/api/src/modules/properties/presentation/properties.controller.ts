import { Public } from '@nestjs/authentication';
import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { z } from 'zod';
import { listPropertiesQuerySchema, type ListPropertiesQuery as Filters } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { PublicCacheInterceptor } from '../../../shared/presentation/public-cache.interceptor.js';
import { CountPropertyTypes, SummarizePropertyTypes } from '../application/queries/count-property-types.js';
import { GetPropertyQuery } from '../application/queries/get-property.query.js';
import { ListCitiesQuery } from '../application/queries/list-cities.query.js';
import { ListPropertiesQuery } from '../application/queries/list-properties.query.js';
import { SimilarPropertiesQuery } from '../application/queries/similar-properties.js';

const similarQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(12).default(3) });

@Public()
@UseInterceptors(PublicCacheInterceptor)
@Controller()
export class PropertiesController {
  constructor(private readonly queries: QueryBus) {}

  @Get('properties')
  list(@Query(new ZodPipe(listPropertiesQuerySchema)) filters: Filters) {
    return this.queries.execute(new ListPropertiesQuery(filters));
  }

  @Get('properties/type-counts')
  countTypes() {
    return this.queries.execute(new CountPropertyTypes());
  }

  @Get('properties/type-summary')
  summarizeTypes() {
    return this.queries.execute(new SummarizePropertyTypes());
  }

  @Get('properties/:ref/similar')
  similar(@Param('ref') ref: string, @Query(new ZodPipe(similarQuerySchema)) q: { limit: number }) {
    return this.queries.execute(new SimilarPropertiesQuery(ref, q.limit));
  }

  @Get('properties/:ref')
  one(@Param('ref') ref: string) {
    return this.queries.execute(new GetPropertyQuery(ref));
  }

  @Get('cities')
  cities() {
    return this.queries.execute(new ListCitiesQuery());
  }
}
