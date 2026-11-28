import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@nestjs/cqrs';
import type { ViewingStatus } from '@dari/shared';
import { DomainError } from '../../../shared/domain/domain-error.js';
import { ViewingRequestedEvent, ViewingStatusChangedEvent } from './events/viewing.events.js';

export interface ViewingProps {
  id: string;
  clientId: string;
  propertyId: string;
  advisorId: string | null;
  status: ViewingStatus;
  contactPhone: string;
  note: string | null;
  scheduledAt: Date | null;
  cancelReason: string | null;
  createdAt: Date;
}

/** The listing being booked, as the domain needs it. */
export interface BookableListing {
  id: string;
  online: boolean;
}

const OPEN: ViewingStatus[] = ['requested', 'confirmed'];

/**
 * A client's request to see a home on video, then its life: requested → confirmed (a time is set)
 * → done, or cancelled at any point before it is done.
 * Invariants: only online homes can be booked; a confirmed viewing has a time in the future;
 * a finished viewing (done or cancelled) never changes again.
 */
export class Viewing extends AggregateRoot {
  private constructor(private readonly props: ViewingProps) {
    super();
  }

  static request(input: { clientId: string; listing: BookableListing; advisorId: string | null; contactPhone: string; note?: string }): Viewing {
    if (!input.listing.online) {
      throw new DomainError('viewing.property_unavailable', 'This home is no longer available to visit.');
    }
    const viewing = new Viewing({
      id: randomUUID(),
      clientId: input.clientId,
      propertyId: input.listing.id,
      advisorId: input.advisorId,
      status: 'requested',
      contactPhone: input.contactPhone,
      note: input.note?.trim() || null,
      scheduledAt: null,
      cancelReason: null,
      createdAt: new Date(),
    });
    viewing.apply(new ViewingRequestedEvent(viewing.id, viewing.props.clientId, viewing.props.propertyId));
    return viewing;
  }

  /** Rebuilds a viewing loaded from storage. No rules run and no events are raised. */
  static restore(props: ViewingProps): Viewing {
    return new Viewing(props);
  }

  get id() { return this.props.id; }
  get status() { return this.props.status; }
  get isOpen() { return OPEN.includes(this.props.status); }

  /** Sets (or moves) the time agreed with the client. */
  confirm(at: Date, now = new Date()) {
    this.assertOpen();
    if (at.getTime() <= now.getTime()) {
      throw new DomainError('viewing.time_in_past', 'Choose a time in the future.');
    }
    this.props.scheduledAt = at;
    this.moveTo('confirmed');
  }

  complete() {
    if (this.props.status !== 'confirmed') {
      throw new DomainError('viewing.not_confirmed', 'Only a confirmed viewing can be marked as done.');
    }
    this.moveTo('done');
  }

  cancel(reason?: string) {
    this.assertOpen();
    this.props.cancelReason = reason?.trim() || null;
    this.moveTo('cancelled');
  }

  toSnapshot(): Readonly<ViewingProps> {
    return { ...this.props };
  }

  private assertOpen() {
    if (!this.isOpen) {
      throw new DomainError('viewing.closed', `This viewing is already ${this.props.status}.`);
    }
  }

  private moveTo(next: ViewingStatus) {
    const from = this.props.status;
    this.props.status = next;
    if (from !== next) this.apply(new ViewingStatusChangedEvent(this.id, from, next));
  }
}
