import { z } from 'zod';

export const PROPERTY_TYPES = ['apartment', 'villa', 'riad', 'house', 'land'] as const;
export const PROPERTY_SORTS = ['newest', 'featured', 'hero', 'price_asc', 'price_desc'] as const;

/** Query string for GET /properties. Strings are coerced because they come from a URL. */
export const listPropertiesQuerySchema = z.object({
  city: z.string().max(60).optional(),
  type: z.enum(PROPERTY_TYPES).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  beds: z.coerce.number().int().min(0).max(20).optional(),
  sort: z.enum(PROPERTY_SORTS).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(8),
  /** Visible map area ("search as I move the map"): south, west, north, east. */
  bbox: z
    .string()
    .regex(/^-?\d+(\.\d+)?(,-?\d+(\.\d+)?){3}$/)
    .transform((v) => {
      const [south, west, north, east] = v.split(',').map(Number) as [number, number, number, number];
      return { south, west, north, east };
    })
    .optional(),
});
export type ListPropertiesQuery = z.infer<typeof listPropertiesQuerySchema>;
