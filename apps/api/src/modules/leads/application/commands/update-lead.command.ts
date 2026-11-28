import { Command } from '@nestjs/cqrs';
import type { UpdateLeadInput } from '@dari/shared';

export class UpdateLeadCommand extends Command<void> {
  constructor(readonly id: string, readonly changes: UpdateLeadInput) {
    super();
  }
}
