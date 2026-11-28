import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@nestjs/cqrs';
import { DomainError } from '../../../shared/domain/domain-error.js';
import { MeetingCancelledEvent, MeetingRescheduledEvent, MeetingScheduledEvent } from './events/meeting.events.js';

export interface Attendee {
  name: string;
  email?: string;
  phone?: string;
  timeZone?: string;
}

export interface MeetingProps {
  id: string;
  calUid: string;
  status: 'scheduled' | 'cancelled';
  startsAt: Date;
  endsAt: Date;
  attendee: Attendee;
  topic?: string;
  propertyRef?: string;
  cancelReason?: string;
}

/**
 * A video call booked with a Dari advisor. Times are stored in UTC; the attendee's time zone
 * is kept so messages can show the time the way they booked it.
 */
export class Meeting extends AggregateRoot {
  private constructor(private props: MeetingProps) {
    super();
  }

  static schedule(input: Omit<MeetingProps, 'id' | 'status' | 'cancelReason'>): Meeting {
    Meeting.assertSlot(input.startsAt, input.endsAt);
    const meeting = new Meeting({ ...input, id: randomUUID(), status: 'scheduled' });
    meeting.apply(new MeetingScheduledEvent(meeting.id, input.startsAt, input.propertyRef));
    return meeting;
  }

  static restore(props: MeetingProps): Meeting {
    return new Meeting(props);
  }

  get id() { return this.props.id; }
  get status() { return this.props.status; }

  /** Cal.com gives a rescheduled booking a new uid; the meeting keeps its own id. */
  reschedule(newCalUid: string, startsAt: Date, endsAt: Date) {
    if (this.props.status === 'cancelled') {
      throw new DomainError('meeting.cancelled', 'A cancelled meeting cannot be rescheduled.');
    }
    Meeting.assertSlot(startsAt, endsAt);
    const from = this.props.startsAt;
    this.props = { ...this.props, calUid: newCalUid, startsAt, endsAt };
    this.apply(new MeetingRescheduledEvent(this.id, from, startsAt));
  }

  /** Idempotent: Cal.com may deliver the same cancellation twice. */
  cancel(reason?: string) {
    if (this.props.status === 'cancelled') return;
    this.props = { ...this.props, status: 'cancelled', cancelReason: reason };
    this.apply(new MeetingCancelledEvent(this.id, reason));
  }

  toSnapshot(): Readonly<MeetingProps> {
    return { ...this.props, attendee: { ...this.props.attendee } };
  }

  private static assertSlot(startsAt: Date, endsAt: Date) {
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
      throw new DomainError('meeting.invalid_slot', 'A meeting must end after it starts.');
    }
  }
}
