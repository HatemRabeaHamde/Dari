import { Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { Mailer } from '@nestjs/mail';
import { env } from '../../../../config/env.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';
import { LeadCreatedEvent } from '../../domain/events/lead-created.event.js';
import { NewLeadMail } from '../../infrastructure/mail/new-lead.mail.js';

/**
 * Emails the Dari team when a form comes in. Runs after the lead is saved; a mail failure is
 * logged and never turns the visitor's request into an error.
 */
@EventsHandler(LeadCreatedEvent)
export class NotifyTeamOnLeadHandler implements IEventHandler<LeadCreatedEvent> {
  private readonly logger = new Logger('Leads');

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: Mailer,
  ) {}

  async handle(event: LeadCreatedEvent) {
    this.logger.log(`New ${event.kind} lead ${event.leadId}`);
    if (!env.TEAM_EMAIL) return;
    try {
      const lead = await this.prisma.lead.findUniqueOrThrow({ where: { id: event.leadId } });
      await this.mailer.send(NewLeadMail, { to: env.TEAM_EMAIL, data: lead, idempotencyKey: `lead-${lead.id}` });
    } catch (e) {
      this.logger.error(`Could not email the team about lead ${event.leadId}: ${e}`);
    }
  }
}
