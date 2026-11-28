import { z } from 'zod';

export const LEAD_KINDS = ['contact', 'sell_request', 'quote_request', 'partner_application', 'alert'] as const;

/** Body for POST /leads. Every public form on the site posts this shape. */
export const createLeadSchema = z.object({
  kind: z.enum(LEAD_KINDS),
  name: z.string().trim().max(120).optional(),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{6,24}$/, 'Invalid phone number').optional(),
  email: z.email().max(200).optional(),
  message: z.string().trim().max(2000).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
  source: z.string().max(120).optional(),
});
export type CreateLeadInput = z.infer<typeof createLeadSchema>;
