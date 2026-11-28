import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Mailer } from '@nestjs/mail';
import { FREE_CANCELLATION_DAYS } from '@dari/shared';
import { env } from '../../../../config/env.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { DepositPaidEvent, ReservationCancelledEvent, UnitReservedEvent } from '../../domain/events/reservation.events.js';
import { NewReservationMail, UnitReservedMail, type ReservationMailData } from '../../infrastructure/mail/reservation.mails.js';

type ReservationEvent = UnitReservedEvent | DepositPaidEvent | ReservationCancelledEvent;

/**
 * Emails the team and the client when a unit is reserved; logs the rest. Runs after the reservation is
 * saved; a mail failure is logged and never undoes the reservation.
 */
@EventsHandler(UnitReservedEvent, DepositPaidEvent, ReservationCancelledEvent)
export class NotifyOnReservationHandler implements IEventHandler<ReservationEvent> {
  private readonly logger = new Logger('Reservations');

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: Mailer,
  ) {}

  async handle(event: ReservationEvent) {
    if (event instanceof DepositPaidEvent) return this.logger.log(`Reservation ${event.reservationId}: deposit received`);
    if (event instanceof ReservationCancelledEvent) return this.logger.log(`Reservation ${event.reservationId} cancelled by ${event.by}; unit released`);

    this.logger.log(`Reservation ${event.reservationId}: unit reserved`);
    try {
      const r = await this.prisma.reservation.findUniqueOrThrow({
        where: { id: event.reservationId },
        include: { client: { select: { name: true, email: true } }, advisor: { select: { name: true } }, unit: { select: { code: true } }, project: { select: { name: true } } },
      });
      const data: ReservationMailData = {
        id: r.id, project: r.project.name, unit: r.unit.code, priceEur: r.priceEur, depositEur: r.depositEur,
        advisorName: r.advisor?.name ?? null, clientName: r.client.name, clientEmail: r.client.email, contactPhone: r.contactPhone,
        freeCancellationUntil: new Date(r.createdAt.getTime() + FREE_CANCELLATION_DAYS * 86_400_000).toDateString(),
      };
      await Promise.all([
        env.TEAM_EMAIL && this.mailer.send(NewReservationMail, { to: env.TEAM_EMAIL, data, idempotencyKey: `reservation-team-${r.id}` }),
        r.client.email && this.mailer.send(UnitReservedMail, { to: r.client.email, data, idempotencyKey: `reservation-client-${r.id}` }),
      ]);
    } catch (e) {
      this.logger.error(`Could not send the emails for reservation ${event.reservationId}: ${e}`);
    }
  }
}
