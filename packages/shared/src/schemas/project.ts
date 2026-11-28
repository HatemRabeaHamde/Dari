import { z } from 'zod';

export const PROJECT_STATUSES = ['draft', 'selling', 'paused', 'sold_out'] as const;
export const UNIT_STATUSES = ['available', 'reserved', 'sold'] as const;

const localized = z.object({ en: z.string().trim().min(1).max(4000) }).catchall(z.string().trim().max(4000));
const quarter = z.string().regex(/^Q[1-4] 20\d\d$/, 'Use a quarter like "Q4 2027"');

export const listProjectsQuerySchema = z.object({
  city: z.string().max(60).optional(),
  sort: z.enum(['delivery', 'price_asc', 'progress']).default('delivery'),
});
export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>;

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  citySlug: z.string().min(1).max(60),
  district: z.string().trim().max(120).optional(),
  developerName: z.string().trim().min(2).max(120),
  description: localized,
  deliveryQuarter: quarter,
  depositPct: z.number().int().min(1).max(50).default(10),
  videoUrl: z.url().max(500).optional(),
  coverUrl: z.url().max(500).optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.omit({ developerName: true }).partial();
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const recordProgressSchema = z.object({
  pct: z.number().int().min(0).max(100),
  note: z.string().trim().max(500).optional(),
});
export type RecordProgressInput = z.infer<typeof recordProgressSchema>;

export const paymentPlanSchema = z.object({
  steps: z
    .array(z.object({ label: z.string().trim().min(1).max(60), pct: z.number().int().min(1).max(100), due: z.string().trim().min(1).max(40) }))
    .min(1)
    .max(12),
});
export type PaymentPlanInput = z.infer<typeof paymentPlanSchema>;

export const addUnitSchema = z.object({
  code: z.string().trim().min(1).max(20),
  bedrooms: z.number().int().min(0).max(20),
  sizeM2: z.number().int().positive().max(100_000),
  floor: z.number().int().min(-5).max(200),
  view: z.string().trim().max(60).optional(),
  priceEur: z.number().int().positive().max(100_000_000),
});
export type AddUnitInput = z.infer<typeof addUnitSchema>;

export const updateUnitSchema = z.object({
  priceEur: z.number().int().positive().max(100_000_000).optional(),
  status: z.enum(UNIT_STATUSES).optional(),
  view: z.string().trim().max(60).optional(),
});
export type UpdateUnitInput = z.infer<typeof updateUnitSchema>;
