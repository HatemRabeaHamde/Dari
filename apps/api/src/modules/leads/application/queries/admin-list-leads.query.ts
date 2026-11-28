import { Query } from '@nestjs/cqrs';
import type { AdminListLeadsQuery as Filters } from '@dari/shared';
import type { Lead } from '../../../../generated/prisma/client.js';
import type { Page } from '../../../../shared/pagination.js';

/** Team space 6.4 "Requests": everything that came in, newest first. */
export class AdminListLeadsQuery extends Query<Page<Lead>> {
  constructor(readonly filters: Filters) {
    super();
  }
}
