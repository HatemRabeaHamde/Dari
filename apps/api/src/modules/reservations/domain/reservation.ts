import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@nestjs/cqrs';
import { FREE_CANCELLATION_DAYS, type ReservationStatus } from '@dari/shared';
import { DomainError } from '../../../shared/domain/domain-error.js';
import { DepositPaidEvent, ReservationCancelledEvent, UnitReservedEvent } from './events/reservation.events.js';

export interface ReservationProps {
  id: string;
  clientId: string;
  unitId: string;
  projectId: string;
  advisorId: string | null;
  status: ReservationStatus;
  contactPhone: string;
  priceEur: number;
  depositEur: number;
  depositPaidAt: Date | null;
  cancelledAt: Date | null;
  cancelReason: string | null;
  createdAt: Date;
}

/** The unit being reserved and its project, as the domain needs them. */
export interface ReservableUnit {
  id: string;
  projectId: string;
  status: 'available' | 'reserved' | 'sold';
  priceEur: number;
  projectSelling: boolean;
  depositPct: number;
}

const DAY = 86_400_000;
const ACTIVE: ReservationStatus[] = ['pending_deposit', 'deposit_paid'];

/**
 * A client holds an off-plan unit: pending_deposit → deposit_paid, or cancelled.
 * Invariants: only an available unit of a project on sale can be reserved; the price and deposit are
 * fixed when reserving; the client may cancel online only within the free-cancellation window
 * (the team may cancel at any time); a cancelled reservation never changes again.
 */
export class Reservation extends AggregateRoot {
  private constructor(private readonly props: ReservationProps) {
    super();
  }

  static reserve(input: { clientId: string; unit: ReservableUnit; advisorId: string | null; contactPhone: string; now?: Date }): Reservation {
    const { unit } = input;
    if (!unit.projectSelling) throw new DomainError('reservation.not_selling', 'This project is not taking reservations right now.');
    if (unit.status !== 'available') throw new DomainError('reservation.unit_taken', 'This unit was just reserved by someone else. Choose another one.');
    const reservation = new Reservation({
      id: randomUUID(),
      clientId: input.clientId,
      unitId: unit.id,
      projectId: unit.projectId,
      advisorId: input.advisorId,
      status: 'pending_deposit',
      contactPhone: input.contactPhone,
      priceEur: unit.priceEur,
      depositEur: Math.round((unit.priceEur * unit.depositPct) / 100),
      depositPaidAt: null,
      cancelledAt: null,
      cancelReason: null,
      createdAt: input.now ?? new Date(),
    });
    reservation.apply(new UnitReservedEvent(reservation.id, unit.id));
    return reservation;
  }

  /** Rebuilds a reservation loaded from storage. No rules run and no events are raised. */
  static restore(props: ReservationProps): Reservation {
    return new Reservation(props);
  }

  get id() { return this.props.id; }
  get status() { return this.props.status; }
  get clientId() { return this.props.clientId; }
  get isActive() { return ACTIVE.includes(this.props.status); }

  freeCancellationUntil(): Date {
    return new Date(this.props.createdAt.getTime() + FREE_CANCELLATION_DAYS * DAY);
  }

  confirmDeposit(now = new Date()) {
    if (this.props.status !== 'pending_deposit') {
      throw new DomainError('reservation.not_pending', `This reservation is ${this.props.status.replace('_', ' ')}.`);
    }
    this.props.status = 'deposit_paid';
    this.props.depositPaidAt = now;
    this.apply(new DepositPaidEvent(this.id));
  }

  cancel(by: 'client' | 'staff', reason?: string, now = new Date()) {
    if (!this.isActive) throw new DomainError('reservation.closed', 'This reservation is already cancelled.');
    if (by === 'client' && now > this.freeCancellationUntil()) {
      throw new DomainError('reservation.cancellation_window_over', `Free cancellation ended after ${FREE_CANCELLATION_DAYS} days. Please talk to your advisor.`);
    }
    this.props.status = 'cancelled';
    this.props.cancelledAt = now;
    this.props.cancelReason = reason?.trim() || null;
    this.apply(new ReservationCancelledEvent(this.id, this.props.unitId, by));
  }

  toSnapshot(): Readonly<ReservationProps> {
    return { ...this.props };
  }
}
