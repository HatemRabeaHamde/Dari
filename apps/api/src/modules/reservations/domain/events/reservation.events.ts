/** A client reserved a unit: the team is told and the client gets a confirmation. */
export class UnitReservedEvent {
  constructor(
    readonly reservationId: string,
    readonly unitId: string,
  ) {}
}

/** The team received the deposit. */
export class DepositPaidEvent {
  constructor(readonly reservationId: string) {}
}

/** The reservation ended without a sale; the unit is available again. */
export class ReservationCancelledEvent {
  constructor(
    readonly reservationId: string,
    readonly unitId: string,
    readonly by: 'client' | 'staff',
  ) {}
}
