import { Body, Controller, Headers, HttpCode, Post, Req, ServiceUnavailableException, UnauthorizedException, type RawBodyRequest } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Public } from '@nestjs/authentication';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request } from 'express';
import { env } from '../../../config/env.js';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { calWebhookSchema, type CalWebhook } from '../application/commands/cal-booking.js';
import { SyncCalBookingCommand, type CalTrigger } from '../application/commands/sync-cal-booking.command.js';
import { isValidCalSignature } from '../infrastructure/cal-signature.js';

const HANDLED: CalTrigger[] = ['BOOKING_CREATED', 'BOOKING_RESCHEDULED', 'BOOKING_CANCELLED'];

/** Cal.com → Dari. Authenticated by the HMAC signature, not by a user, so it is @Public(). */
@Public()
@SkipThrottle()
@Controller('webhooks/cal')
export class CalWebhookController {
  constructor(private readonly commands: CommandBus) {}

  @Post()
  @HttpCode(200)
  async receive(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-cal-signature-256') signature: string | undefined,
    @Body(new ZodPipe(calWebhookSchema)) body: CalWebhook,
  ) {
    if (!env.CAL_WEBHOOK_SECRET) throw new ServiceUnavailableException('Cal.com webhook is not configured');
    if (!req.rawBody || !isValidCalSignature(req.rawBody, signature, env.CAL_WEBHOOK_SECRET)) {
      throw new UnauthorizedException('Invalid signature');
    }
    // Cal.com sends PING when the webhook is created, and other triggers we don't use: acknowledge them.
    if (!HANDLED.includes(body.triggerEvent as CalTrigger) || !body.payload) return { outcome: 'ignored' };
    return this.commands.execute(new SyncCalBookingCommand(body.triggerEvent as CalTrigger, body.payload));
  }
}
