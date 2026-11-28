import { Module } from '@nestjs/common';
import { CreateLeadHandler } from './application/commands/create-lead.handler.js';
import { UpdateLeadHandler } from './application/commands/update-lead.handler.js';
import { AdminListLeadsHandler } from './application/queries/admin-list-leads.handler.js';
import { AdminLeadsController } from './presentation/admin-leads.controller.js';
import { NotifyTeamOnLeadHandler } from './application/events/notify-team-on-lead.handler.js';
import { LeadRepository } from './domain/lead.repository.js';
import { PrismaLeadRepository } from './infrastructure/prisma-lead.repository.js';
import { NewLeadMail } from './infrastructure/mail/new-lead.mail.js';
import { LeadsController } from './presentation/leads.controller.js';

@Module({
  controllers: [LeadsController, AdminLeadsController],
  providers: [
    CreateLeadHandler,
    UpdateLeadHandler,
    AdminListLeadsHandler,
    NotifyTeamOnLeadHandler,
    NewLeadMail,
    { provide: LeadRepository, useClass: PrismaLeadRepository },
  ],
})
export class LeadsModule {}
