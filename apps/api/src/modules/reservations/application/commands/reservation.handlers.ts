import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { AdvisorPicker } from '../../../../shared/domain/advisor-picker.js';
import { DomainError } from '../../../../shared/domain/domain-error.js';
import { Reservation } from '../../domain/reservation.js';
import { ReservationRepository, UnitLookup, UnitTakenError } from '../../domain/reservation.repository.js';
import { CancelReservationCommand, ConfirmDepositCommand, ReserveUnitCommand } from './reservation.commands.js';

@CommandHandler(ReserveUnitCommand)
export class ReserveUnitHandler implements ICommandHandler<ReserveUnitCommand> {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly units: UnitLookup,
    private readonly advisors: AdvisorPicker,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ clientId, input }: ReserveUnitCommand) {
    const unit = await this.units.find(input.projectSlug, input.unitCode);
    if (!unit) throw new NotFoundException('Unit not found');
    const reservation = this.publisher.mergeObjectContext(
      Reservation.reserve({ clientId, unit, advisorId: await this.advisors.pick(), contactPhone: input.phone }),
    );
    try {
      await this.reservations.save(reservation);
    } catch (e) {
      if (e instanceof UnitTakenError) throw new DomainError('reservation.unit_taken', 'This unit was just reserved by someone else. Choose another one.');
      throw e;
    }
    reservation.commit(); // events go out only after the reservation and the unit are stored
    return { id: reservation.id };
  }
}

@CommandHandler(CancelReservationCommand)
export class CancelReservationHandler implements ICommandHandler<CancelReservationCommand> {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ id, by, reason }: CancelReservationCommand) {
    const found = await this.reservations.findById(id);
    // A client cancelling someone else's reservation gets the same 404 as for a missing one.
    if (!found || (by !== 'staff' && found.clientId !== by.client)) throw new NotFoundException('Reservation not found');
    const reservation = this.publisher.mergeObjectContext(found);
    reservation.cancel(by === 'staff' ? 'staff' : 'client', reason);
    await this.reservations.save(reservation);
    reservation.commit();
  }
}

@CommandHandler(ConfirmDepositCommand)
export class ConfirmDepositHandler implements ICommandHandler<ConfirmDepositCommand> {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ id }: ConfirmDepositCommand) {
    const found = await this.reservations.findById(id);
    if (!found) throw new NotFoundException('Reservation not found');
    const reservation = this.publisher.mergeObjectContext(found);
    reservation.confirmDeposit();
    await this.reservations.save(reservation);
    reservation.commit();
  }
}
