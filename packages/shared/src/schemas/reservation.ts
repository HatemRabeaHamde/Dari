import { z } from 'zod';

export const RESERVATION_STATUSES = ['pending_deposit', 'deposit_paid', 'cancelled'] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

/** Days after reserving during which the client may cancel online and get the deposit back in full. */
export const FREE_CANCELLATION_DAYS = 14;

/** Body for POST /reservations (Figma 2.4 "Confirm reservation"). */
export const reserveUnitSchema = z.strictObject({
  projectSlug: z.string().trim().regex(/^[a-z0-9-]{1,80}$/),
  unitCode: z.string().trim().regex(/^[A-Za-z0-9-]{1,20}$/),
  /** WhatsApp number in international form: the advisor sends the payment details there. */
  phone: z.string().trim().transform((v) => v.replace(/[\s()-]/g, '')).pipe(z.e164()),
});
export type ReserveUnitInput = z.infer<typeof reserveUnitSchema>;

export const cancelReservationSchema = z.strictObject({
  reason: z.string().trim().max(300).optional(),
});
export type CancelReservationInput = z.infer<typeof cancelReservationSchema>;

export const adminListReservationsQuerySchema = z.object({
  status: z.enum(RESERVATION_STATUSES).optional(),
});

/** One reservation as the client sees it (2.5 confirmation, dashboard). */
export interface ReservationDto {
  id: string;
  status: ReservationStatus;
  createdAt: string;
  /** Until when the client can still cancel online for free; null once cancelled. */
  freeCancellationUntil: string | null;
  priceEur: number;
  depositEur: number;
  depositPaidAt: string | null;
  advisor: { name: string } | null;
  unit: { code: string; bedrooms: number; sizeM2: number; floor: number };
  project: { slug: string; name: string; city: Record<string, string>; deliveryQuarter: string; photo: string | null; paymentSteps: number };
}
