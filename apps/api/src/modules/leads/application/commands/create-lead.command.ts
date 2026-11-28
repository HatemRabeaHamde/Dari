import { Command } from '@nestjs/cqrs';
import type { CreateLeadInput } from '@dari/shared';

export class CreateLeadCommand extends Command<{ id: string }> {
  constructor(readonly input: CreateLeadInput) {
    super();
  }
}
