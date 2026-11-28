import { Logger } from '@nestjs/common';
import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { Meeting } from '../../domain/meeting.js';
import { MeetingRepository } from '../../domain/meeting.repository.js';
import { SyncCalBookingCommand } from './sync-cal-booking.command.js';

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

@CommandHandler(SyncCalBookingCommand)
export class SyncCalBookingHandler implements ICommandHandler<SyncCalBookingCommand> {
  private readonly logger = new Logger('Meetings');

  constructor(
    private readonly meetings: MeetingRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ trigger, booking }: SyncCalBookingCommand) {
    const startsAt = new Date(booking.startTime);
    const endsAt = new Date(booking.endTime);

    if (trigger === 'BOOKING_CANCELLED') {
      const found = await this.meetings.findByCalUid(booking.uid);
      if (!found) return this.ignore(`cancel for unknown booking ${booking.uid}`);
      return this.run(found, (m) => m.cancel(text(booking.cancellationReason)), 'cancelled');
    }

    if (trigger === 'BOOKING_RESCHEDULED' && booking.rescheduleUid) {
      if (await this.meetings.findByCalUid(booking.uid)) return { outcome: 'ignored' as const }; // already applied
      const found = await this.meetings.findByCalUid(booking.rescheduleUid);
      if (found) return this.run(found, (m) => m.reschedule(booking.uid, startsAt, endsAt), 'rescheduled');
      // We never saw the original booking: treat the new slot as a fresh meeting.
    }

    if (await this.meetings.findByCalUid(booking.uid)) return { outcome: 'ignored' as const }; // retried delivery
    const attendee = booking.attendees[0];
    const meeting = Meeting.schedule({
      calUid: booking.uid,
      startsAt,
      endsAt,
      attendee: {
        name: attendee.name,
        email: text(attendee.email),
        timeZone: text(attendee.timeZone),
        phone: text(booking.responses?.attendeePhoneNumber?.value) ?? text(booking.responses?.whatsapp?.value),
      },
      topic: text(booking.title),
      propertyRef: text(booking.metadata?.ref),
    });
    return this.run(meeting, () => undefined, 'scheduled');
  }

  private async run(meeting: Meeting, change: (m: Meeting) => void, outcome: 'scheduled' | 'rescheduled' | 'cancelled') {
    const m = this.publisher.mergeObjectContext(meeting);
    change(m);
    await this.meetings.save(m);
    m.commit();
    return { outcome };
  }

  private ignore(why: string) {
    this.logger.warn(`Ignored Cal.com event: ${why}`);
    return { outcome: 'ignored' as const };
  }
}
