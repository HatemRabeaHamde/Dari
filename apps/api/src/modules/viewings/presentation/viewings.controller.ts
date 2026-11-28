import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { requestViewingSchema, type RequestViewingInput, type RequestViewingResult } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import type { AuthUser } from '../../identity/domain/auth-user.js';
import { ClientPolicy } from '../../identity/application/policies/client.policy.js';
import { RequestViewingCommand } from '../application/commands/viewing.commands.js';
import { GetMyViewingQuery, ListMyViewingsQuery } from '../application/queries/viewing.queries.js';

/** A signed-in client's viewings (Figma 1.6 / 1.7). Anonymous: 401. Staff: 403. */
@Controller()
@Can(ClientPolicy, 'book')
export class ViewingsController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Post('viewings')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async request(@CurrentUser() user: AuthUser, @Body(new ZodPipe(requestViewingSchema)) body: RequestViewingInput): Promise<RequestViewingResult> {
    const { id, alreadyRequested } = await this.commands.execute(new RequestViewingCommand(user.id, body));
    return { viewing: await this.queries.execute(new GetMyViewingQuery(user.id, id)), alreadyRequested };
  }

  @Get('me/viewings')
  mine(@CurrentUser() user: AuthUser) {
    return this.queries.execute(new ListMyViewingsQuery(user.id));
  }

  @Get('me/viewings/:id')
  one(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.queries.execute(new GetMyViewingQuery(user.id, id));
  }
}
