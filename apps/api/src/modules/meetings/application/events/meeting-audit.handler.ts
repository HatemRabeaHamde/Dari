import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { MeetingCancelledEvent, MeetingRescheduledEvent, MeetingScheduledEvent } from '../../domain/events/meeting.events.js';

type MeetingEvent = MeetingScheduledEvent | MeetingRescheduledEvent | MeetingCancelledEvent;

/** Logs bookings. The WhatsApp confirmation to the client hangs off MeetingScheduledEvent later. */
@EventsHandler(MeetingScheduledEvent, MeetingRescheduledEvent, MeetingCancelledEvent)
export class MeetingAuditHandler implements IEventHandler<MeetingEvent> {
  private readonly logger = new Logger('Meetings');

  handle(event: MeetingEvent) {
    this.logger.log(`${event.constructor.name} ${event.meetingId}`);
  }
}
