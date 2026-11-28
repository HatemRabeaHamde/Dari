import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Can } from '@nestjs/authorization';
import { adminListReservationsQuerySchema, cancelReservationSchema, type CancelReservationInput, type ReservationStatus } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { StaffPolicy } from '../../identity/application/policies/staff.policy.js';
import { CancelReservationCommand, ConfirmDepositCommand } from '../application/commands/reservation.commands.js';
import { AdminListReservationsQuery } from '../application/queries/reservation.queries.js';

@Controller('admin/reservations')
@Can(StaffPolicy, 'manage')
export class AdminReservationsController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Get()
  list(@Query(new ZodPipe(adminListReservationsQuerySchema)) q: { status?: ReservationStatus }) {
    return this.queries.execute(new AdminListReservationsQuery(q.status));
  }

  @Post(':id/deposit-paid')
  @HttpCode(204)
  async depositPaid(@Param('id') id: string) {
    await this.commands.execute(new ConfirmDepositCommand(id));
  }

  @Post(':id/cancel')
  @HttpCode(204)
  async cancel(@Param('id') id: string, @Body(new ZodPipe(cancelReservationSchema)) body: CancelReservationInput) {
    await this.commands.execute(new CancelReservationCommand(id, 'staff', body.reason));
  }
}
