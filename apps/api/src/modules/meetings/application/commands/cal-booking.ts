import { z } from 'zod';

/**
 * The part of a Cal.com webhook this app reads. Cal.com sends more; unknown fields are ignored.
 * Our booking form asks for a WhatsApp number (`attendeePhoneNumber`) and the property page
 * passes `metadata.ref`.
 */
export const calWebhookSchema = z.object({
  triggerEvent: z.string(),
  payload: z
    .object({
      uid: z.string().min(1),
      rescheduleUid: z.string().optional().nullable(),
      title: z.string().optional(),
      startTime: z.string(),
      endTime: z.string(),
      cancellationReason: z.string().optional().nullable(),
      attendees: z.array(z.object({ name: z.string(), email: z.string().optional(), timeZone: z.string().optional() })).min(1),
      responses: z.record(z.string(), z.object({ value: z.unknown() }).partial()).optional(),
      metadata: z.record(z.string(), z.unknown()).optional(),
    })
    .optional(),
});
export type CalWebhook = z.infer<typeof calWebhookSchema>;
export type CalBooking = NonNullable<CalWebhook['payload']>;
