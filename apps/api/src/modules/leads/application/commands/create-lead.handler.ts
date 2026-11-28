import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { Lead } from '../../domain/lead.js';
import { LeadRepository } from '../../domain/lead.repository.js';
import { CreateLeadCommand } from './create-lead.command.js';

@CommandHandler(CreateLeadCommand)
export class CreateLeadHandler implements ICommandHandler<CreateLeadCommand> {
  constructor(
    private readonly leads: LeadRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ input }: CreateLeadCommand) {
    const lead = this.publisher.mergeObjectContext(Lead.create(input));
    await this.leads.save(lead);
    lead.commit(); // events go out only after the lead is stored
    return { id: lead.id };
  }
}
