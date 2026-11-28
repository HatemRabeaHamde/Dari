import { Module } from '@nestjs/common';
import { ChangeViewingStatusHandler, RequestViewingHandler } from './application/commands/viewing.handlers.js';
import { NotifyOnViewingHandler } from './application/events/notify-on-viewing.handler.js';
import { AdminListViewingsHandler, GetMyViewingHandler, ListMyViewingsHandler } from './application/queries/viewing.queries.js';
import { ListingLookup, ViewingRepository } from './domain/viewing.repository.js';
import { NewViewingMail, ViewingRequestedMail } from './infrastructure/mail/viewing.mails.js';
import { PrismaListingLookup, PrismaViewingRepository } from './infrastructure/prisma-viewing.repository.js';
import { AdminViewingsController } from './presentation/admin-viewings.controller.js';
import { ViewingsController } from './presentation/viewings.controller.js';

/** Video viewings booked by signed-in clients, followed by an advisor (Figma 1.6 / 1.7). */
@Module({
  controllers: [ViewingsController, AdminViewingsController],
  providers: [
    RequestViewingHandler,
    ChangeViewingStatusHandler,
    GetMyViewingHandler,
    ListMyViewingsHandler,
    AdminListViewingsHandler,
    NotifyOnViewingHandler,
    NewViewingMail,
    ViewingRequestedMail,
    { provide: ViewingRepository, useClass: PrismaViewingRepository },
    { provide: ListingLookup, useClass: PrismaListingLookup },
  ],
})
export class ViewingsModule {}
