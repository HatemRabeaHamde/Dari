import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Mailer } from '@nestjs/mail';
import { env } from '../../../../config/env.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { ViewingRequestedEvent, ViewingStatusChangedEvent } from '../../domain/events/viewing.events.js';
import { NewViewingMail, ViewingRequestedMail, type ViewingMailData } from '../../infrastructure/mail/viewing.mails.js';

/**
 * Emails the team and the client when a viewing is booked. Runs after the viewing is saved;
 * a mail failure is logged and never turns the client's booking into an error.
 */
@EventsHandler(ViewingRequestedEvent, ViewingStatusChangedEvent)
export class NotifyOnViewingHandler implements IEventHandler<ViewingRequestedEvent | ViewingStatusChangedEvent> {
  private readonly logger = new Logger('Viewings');

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: Mailer,
  ) {}

  async handle(event: ViewingRequestedEvent | ViewingStatusChangedEvent) {
    if (event instanceof ViewingStatusChangedEvent) {
      this.logger.log(`Viewing ${event.viewingId}: ${event.from} → ${event.to}`);
      return;
    }
    this.logger.log(`Viewing ${event.viewingId} requested`);
    try {
      const v = await this.prisma.viewing.findUniqueOrThrow({
        where: { id: event.viewingId },
        include: { client: { select: { name: true, email: true, locale: true } }, advisor: { select: { name: true } }, property: { select: { ref: true, title: true } } },
      });
      const titles = v.property.title as Record<string, string>;
      const data: ViewingMailData = {
        id: v.id, ref: v.property.ref, title: titles[v.client.locale] ?? titles.en ?? v.property.ref,
        advisorName: v.advisor?.name ?? null, clientName: v.client.name, clientEmail: v.client.email,
        contactPhone: v.contactPhone, note: v.note,
      };
      await Promise.all([
        env.TEAM_EMAIL && this.mailer.send(NewViewingMail, { to: env.TEAM_EMAIL, data, idempotencyKey: `viewing-team-${v.id}` }),
        v.client.email && this.mailer.send(ViewingRequestedMail, { to: v.client.email, data, idempotencyKey: `viewing-client-${v.id}` }),
      ]);
    } catch (e) {
      this.logger.error(`Could not send the emails for viewing ${event.viewingId}: ${e}`);
    }
  }
}
