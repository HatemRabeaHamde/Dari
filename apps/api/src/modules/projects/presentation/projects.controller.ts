import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Public } from '@nestjs/authentication';
import { listProjectsQuerySchema, type ListProjectsQuery as Filters } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { PublicCacheInterceptor } from '../../../shared/presentation/public-cache.interceptor.js';
import { GetProjectQuery, ListProjectsQuery } from '../application/queries/project.queries.js';

@Public()
@UseInterceptors(PublicCacheInterceptor)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly queries: QueryBus) {}

  @Get()
  list(@Query(new ZodPipe(listProjectsQuerySchema)) filters: Filters) {
    return this.queries.execute(new ListProjectsQuery(filters));
  }

  @Get(':slug')
  one(@Param('slug') slug: string) {
    return this.queries.execute(new GetProjectQuery(slug));
  }
}
