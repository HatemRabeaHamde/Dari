import { Module } from '@nestjs/common';
import { SyncCalBookingHandler } from './application/commands/sync-cal-booking.handler.js';
import { MeetingAuditHandler } from './application/events/meeting-audit.handler.js';
import { NotifyTeamOnMeetingHandler } from './application/events/notify-team-on-meeting.handler.js';
import { MeetingBookedMail } from './infrastructure/mail/meeting-booked.mail.js';
import { AdminListMeetingsHandler } from './application/queries/admin-list-meetings.js';
import { MeetingRepository } from './domain/meeting.repository.js';
import { PrismaMeetingRepository } from './infrastructure/prisma-meeting.repository.js';
import { AdminMeetingsController } from './presentation/admin-meetings.controller.js';
import { CalWebhookController } from './presentation/cal-webhook.controller.js';

/** Video calls booked on Cal.com, synced through its webhook. */
@Module({
  controllers: [CalWebhookController, AdminMeetingsController],
  providers: [SyncCalBookingHandler, AdminListMeetingsHandler, MeetingAuditHandler, NotifyTeamOnMeetingHandler, MeetingBookedMail, { provide: MeetingRepository, useClass: PrismaMeetingRepository }],
})
export class MeetingsModule {}
