import { Controller, Get, Query } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Can } from '@nestjs/authorization';
import { StaffPolicy } from '../../identity/application/policies/staff.policy.js';
import { AdminListMeetingsQuery } from '../application/queries/admin-list-meetings.js';

@Controller('admin/meetings')
@Can(StaffPolicy, 'manage')
export class AdminMeetingsController {
  constructor(private readonly queries: QueryBus) {}

  @Get()
  list(@Query('includePast') includePast?: string) {
    return this.queries.execute(new AdminListMeetingsQuery(includePast === 'true'));
  }
}
