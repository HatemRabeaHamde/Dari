import { Command } from '@nestjs/cqrs';
import type { CalBooking } from './cal-booking.js';

export type CalTrigger = 'BOOKING_CREATED' | 'BOOKING_RESCHEDULED' | 'BOOKING_CANCELLED';

/** Applies one Cal.com booking event. Safe to run twice for the same event (Cal.com retries). */
export class SyncCalBookingCommand extends Command<{ outcome: 'scheduled' | 'rescheduled' | 'cancelled' | 'ignored' }> {
  constructor(readonly trigger: CalTrigger, readonly booking: CalBooking) {
    super();
  }
}
