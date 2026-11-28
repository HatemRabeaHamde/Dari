import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { cancelReservationSchema, reserveUnitSchema, type CancelReservationInput, type ReservationDto, type ReserveUnitInput } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import type { AuthUser } from '../../identity/domain/auth-user.js';
import { ClientPolicy } from '../../identity/application/policies/client.policy.js';
import { CancelReservationCommand, ReserveUnitCommand } from '../application/commands/reservation.commands.js';
import { GetMyReservationQuery, ListMyReservationsQuery } from '../application/queries/reservation.queries.js';

/** A signed-in client's reservations (Figma 2.4 / 2.5, dashboard). Anonymous: 401. Staff: 403. */
@Controller()
@Can(ClientPolicy, 'book')
export class ReservationsController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Post('reservations')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async reserve(@CurrentUser() user: AuthUser, @Body(new ZodPipe(reserveUnitSchema)) body: ReserveUnitInput): Promise<ReservationDto> {
    const { id } = await this.commands.execute(new ReserveUnitCommand(user.id, body));
    return this.queries.execute(new GetMyReservationQuery(user.id, id));
  }

  @Get('me/reservations')
  mine(@CurrentUser() user: AuthUser) {
    return this.queries.execute(new ListMyReservationsQuery(user.id));
  }

  @Get('me/reservations/:id')
  one(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.queries.execute(new GetMyReservationQuery(user.id, id));
  }

  @Post('me/reservations/:id/cancel')
  @HttpCode(204)
  async cancel(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodPipe(cancelReservationSchema)) body: CancelReservationInput) {
    await this.commands.execute(new CancelReservationCommand(id, { client: user.id }, body.reason));
  }
}
