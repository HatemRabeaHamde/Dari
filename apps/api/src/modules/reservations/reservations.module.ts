import { Module } from '@nestjs/common';
import { CancelReservationHandler, ConfirmDepositHandler, ReserveUnitHandler } from './application/commands/reservation.handlers.js';
import { NotifyOnReservationHandler } from './application/events/notify-on-reservation.handler.js';
import { AdminListReservationsHandler, GetMyReservationHandler, ListMyReservationsHandler } from './application/queries/reservation.queries.js';
import { ReservationRepository, UnitLookup } from './domain/reservation.repository.js';
import { NewReservationMail, UnitReservedMail } from './infrastructure/mail/reservation.mails.js';
import { PrismaReservationRepository, PrismaUnitLookup } from './infrastructure/prisma-reservation.repository.js';
import { AdminReservationsController } from './presentation/admin-reservations.controller.js';
import { ReservationsController } from './presentation/reservations.controller.js';

/** Off-plan unit reservations by signed-in clients (Figma 2.3 – 2.5). Keeps Unit.status in step. */
@Module({
  controllers: [ReservationsController, AdminReservationsController],
  providers: [
    ReserveUnitHandler,
    CancelReservationHandler,
    ConfirmDepositHandler,
    GetMyReservationHandler,
    ListMyReservationsHandler,
    AdminListReservationsHandler,
    NotifyOnReservationHandler,
    NewReservationMail,
    UnitReservedMail,
    { provide: ReservationRepository, useClass: PrismaReservationRepository },
    { provide: UnitLookup, useClass: PrismaUnitLookup },
  ],
})
export class ReservationsModule {}
