import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import type { Meeting } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';

/** Team space: upcoming calls first; `includePast` adds the last 30 days. */
export class AdminListMeetingsQuery extends Query<Meeting[]> {
  constructor(readonly includePast: boolean) {
    super();
  }
}

@QueryHandler(AdminListMeetingsQuery)
export class AdminListMeetingsHandler implements IQueryHandler<AdminListMeetingsQuery> {
  constructor(private readonly prisma: PrismaService) {}

  execute({ includePast }: AdminListMeetingsQuery) {
    const from = includePast ? new Date(Date.now() - 30 * 86_400_000) : new Date();
    return this.prisma.meeting.findMany({ where: { startsAt: { gte: from } }, orderBy: { startsAt: 'asc' }, take: 200 });
  }
}
