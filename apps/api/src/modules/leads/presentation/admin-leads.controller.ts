import { Body, Controller, Get, HttpCode, Param, Patch, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Can } from '@nestjs/authorization';
import { adminListLeadsQuerySchema, updateLeadSchema, type AdminListLeadsQuery as Filters, type UpdateLeadInput } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { StaffPolicy } from '../../identity/application/policies/staff.policy.js';
import { UpdateLeadCommand } from '../application/commands/update-lead.command.js';
import { AdminListLeadsQuery } from '../application/queries/admin-list-leads.query.js';

@Controller('admin/leads')
@Can(StaffPolicy, 'manage')
export class AdminLeadsController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Get()
  list(@Query(new ZodPipe(adminListLeadsQuerySchema)) filters: Filters) {
    return this.queries.execute(new AdminListLeadsQuery(filters));
  }

  @Patch(':id')
  @HttpCode(204)
  update(@Param('id') id: string, @Body(new ZodPipe(updateLeadSchema)) body: UpdateLeadInput) {
    return this.commands.execute(new UpdateLeadCommand(id, body));
  }
}
