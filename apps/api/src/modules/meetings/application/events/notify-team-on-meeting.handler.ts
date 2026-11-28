import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Mailer } from '@nestjs/mail';
import { env } from '../../../../config/env.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { MeetingScheduledEvent } from '../../domain/events/meeting.events.js';
import { MeetingBookedMail } from '../../infrastructure/mail/meeting-booked.mail.js';

/** Emails the team when a client books a call. Failures are logged; the webhook still answers 200. */
@EventsHandler(MeetingScheduledEvent)
export class NotifyTeamOnMeetingHandler implements IEventHandler<MeetingScheduledEvent> {
  private readonly logger = new Logger('Meetings');

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: Mailer,
  ) {}

  async handle(event: MeetingScheduledEvent) {
    if (!env.TEAM_EMAIL) return;
    try {
      const meeting = await this.prisma.meeting.findUniqueOrThrow({ where: { id: event.meetingId } });
      await this.mailer.send(MeetingBookedMail, { to: env.TEAM_EMAIL, data: meeting, idempotencyKey: `meeting-${meeting.id}` });
    } catch (e) {
      this.logger.error(`Could not email the team about meeting ${event.meetingId}: ${e}`);
    }
  }
}
