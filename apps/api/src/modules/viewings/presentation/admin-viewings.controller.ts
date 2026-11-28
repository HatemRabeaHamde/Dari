import { Body, Controller, Get, HttpCode, Param, Patch, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Can } from '@nestjs/authorization';
import { adminListViewingsQuerySchema, updateViewingSchema, type UpdateViewingInput, type ViewingStatus } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { StaffPolicy } from '../../identity/application/policies/staff.policy.js';
import { ChangeViewingStatusCommand } from '../application/commands/viewing.commands.js';
import { AdminListViewingsQuery } from '../application/queries/viewing.queries.js';

@Controller('admin/viewings')
@Can(StaffPolicy, 'manage')
export class AdminViewingsController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Get()
  list(@Query(new ZodPipe(adminListViewingsQuerySchema)) q: { status?: ViewingStatus }) {
    return this.queries.execute(new AdminListViewingsQuery(q.status));
  }

  @Patch(':id')
  @HttpCode(204)
  async update(@Param('id') id: string, @Body(new ZodPipe(updateViewingSchema)) body: UpdateViewingInput) {
    await this.commands.execute(new ChangeViewingStatusCommand(id, body));
  }
}
