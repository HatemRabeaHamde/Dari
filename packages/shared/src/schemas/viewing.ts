import { z } from 'zod';

export const VIEWING_STATUSES = ['requested', 'confirmed', 'done', 'cancelled'] as const;
export type ViewingStatus = (typeof VIEWING_STATUSES)[number];

/** Body for POST /viewings: a signed-in client asks for a video viewing of one listing. */
export const requestViewingSchema = z.strictObject({
  propertyRef: z.string().trim().regex(/^DR-\d{1,8}$/),
  /** WhatsApp number in international form, e.g. +31612345678: the advisor sets the time there. */
  phone: z.string().trim().transform((v) => v.replace(/[\s()-]/g, '')).pipe(z.e164()),
  note: z.string().trim().max(500).optional(),
});
export type RequestViewingInput = z.infer<typeof requestViewingSchema>;

/** Body for PATCH /admin/viewings/:id: staff confirm a time, mark it done, or cancel. */
export const updateViewingSchema = z.discriminatedUnion('status', [
  z.strictObject({ status: z.literal('confirmed'), scheduledAt: z.iso.datetime({ offset: true }) }),
  z.strictObject({ status: z.literal('done') }),
  z.strictObject({ status: z.literal('cancelled'), reason: z.string().trim().max(300).optional() }),
]);
export type UpdateViewingInput = z.infer<typeof updateViewingSchema>;

export const adminListViewingsQuerySchema = z.object({
  status: z.enum(VIEWING_STATUSES).optional(),
});

/** One viewing as the client sees it (profile, header bell, booking confirmation). */
export interface ViewingDto {
  id: string;
  status: ViewingStatus;
  scheduledAt: string | null;
  createdAt: string;
  advisor: { name: string } | null;
  property: { ref: string; title: Record<string, string>; city: Record<string, string>; photo: string | null; priceEur: number };
}

/** Answer to POST /viewings. `alreadyRequested`: the client had an open request for this home, nothing new was made. */
export interface RequestViewingResult {
  viewing: ViewingDto;
  alreadyRequested: boolean;
}
