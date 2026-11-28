import type { ReservableUnit, Reservation } from './reservation.js';

/** save() lost the race: another client took the unit between reading and saving. */
export class UnitTakenError extends Error {
  constructor() {
    super('The unit is no longer available');
  }
}

/**
 * Port owned by the domain; the abstract class is also the Nest injection token.
 * save() keeps the unit in step with the reservation in one transaction: reserving marks it reserved
 * (only if it is still available, else UnitTakenError), cancelling makes it available again.
 */
export abstract class ReservationRepository {
  abstract save(reservation: Reservation): Promise<void>;
  abstract findById(id: string): Promise<Reservation | null>;
}

/** Reads a project's unit for reserving, without reaching into the projects module's repository. */
export abstract class UnitLookup {
  abstract find(projectSlug: string, unitCode: string): Promise<ReservableUnit | null>;
}
