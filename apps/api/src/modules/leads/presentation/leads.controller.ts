import { Public } from '@nestjs/authentication';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Throttle } from '@nestjs/throttler';
import { createLeadSchema, type CreateLeadInput } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { CreateLeadCommand } from '../application/commands/create-lead.command.js';

@Public()
@Controller('leads')
export class LeadsController {
  constructor(private readonly commands: CommandBus) {}

  /** Every public form posts here. Tighter rate limit because it is open to anyone. */
  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@Body(new ZodPipe(createLeadSchema)) body: CreateLeadInput) {
    return this.commands.execute(new CreateLeadCommand(body));
  }
}
