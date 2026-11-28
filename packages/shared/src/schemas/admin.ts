import { z } from 'zod';
import { LEAD_KINDS } from './lead.js';
import { PROPERTY_TYPES } from './property.js';

export const PROPERTY_STATUSES = ['draft', 'online', 'paused', 'sold', 'waiting_visit'] as const;
export const LEAD_STATUSES = ['new', 'in_progress', 'done'] as const;

/** Text in every language the site supports; English is the fallback and is required. */
const localized = z.object({ en: z.string().trim().min(1).max(4000) }).catchall(z.string().trim().max(4000));

export const createPropertySchema = z.object({
  type: z.enum(PROPERTY_TYPES),
  citySlug: z.string().min(1).max(60),
  district: z.string().trim().max(120).optional(),
  title: localized,
  description: localized,
  priceEur: z.number().int().positive().max(100_000_000),
  beds: z.number().int().min(0).max(50).optional(),
  baths: z.number().int().min(0).max(50).optional(),
  areaM2: z.number().int().positive().max(1_000_000).optional(),
  plotM2: z.number().int().positive().max(10_000_000).optional(),
  features: z.array(z.string().trim().min(1).max(80)).max(40).default([]),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  builtYear: z.number().int().min(1500).max(2100).optional(),
  /** Short distances shown on the map, e.g. "15 min to the Medina · 25 min to the airport". */
  locationNote: localized.optional(),
});
export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

/** Every field optional; price changes go through the same body. */
export const updatePropertySchema = createPropertySchema.partial().omit({ features: true }).extend({
  features: z.array(z.string().trim().min(1).max(80)).max(40).optional(),
});
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>;

export const adminListPropertiesQuerySchema = z.object({
  status: z.enum(PROPERTY_STATUSES).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type AdminListPropertiesQuery = z.infer<typeof adminListPropertiesQuerySchema>;

export const adminListLeadsQuerySchema = z.object({
  kind: z.enum(LEAD_KINDS).optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type AdminListLeadsQuery = z.infer<typeof adminListLeadsQuerySchema>;

export const updateLeadSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  staffNote: z.string().trim().max(2000).optional(),
});
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;

/** A video hosted elsewhere. Only YouTube and Vimeo, so the page can embed it in a sandboxed player. */
export const videoLinkSchema = z.object({ url: z.url().max(500) });
export type VideoLinkInput = z.infer<typeof videoLinkSchema>;
