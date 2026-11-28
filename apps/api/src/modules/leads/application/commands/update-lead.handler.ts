import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { LeadRepository } from '../../domain/lead.repository.js';
import { UpdateLeadCommand } from './update-lead.command.js';

@CommandHandler(UpdateLeadCommand)
export class UpdateLeadHandler implements ICommandHandler<UpdateLeadCommand> {
  constructor(
    private readonly leads: LeadRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ id, changes }: UpdateLeadCommand) {
    const found = await this.leads.findById(id);
    if (!found) throw new NotFoundException('Lead not found');
    const lead = this.publisher.mergeObjectContext(found);
    if (changes.status) lead.changeStatus(changes.status);
    if (changes.staffNote !== undefined) lead.addStaffNote(changes.staffNote);
    await this.leads.save(lead);
    lead.commit();
  }
}
