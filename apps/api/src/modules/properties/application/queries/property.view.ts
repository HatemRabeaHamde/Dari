import type { Prisma } from '../../../../generated/prisma/client.js';

/**
 * Read model returned to the website. Queries read straight from Prisma (CQRS read side);
 * only commands go through aggregates and repositories.
 */
export const propertyViewInclude = {
  city: true,
  media: { orderBy: { position: 'asc' } },
} satisfies Prisma.PropertyInclude;

export type PropertyView = Prisma.PropertyGetPayload<{ include: typeof propertyViewInclude }>;

/**
 * Public coordinates are rounded to 3 decimals (about 100 m): enough for the map and the
 * "approximate area" circle, never the exact door. Staff endpoints return the exact point.
 */
export function approximateLocation<T extends { lat: number | null; lng: number | null }>(row: T): T {
  const round = (n: number | null) => (n === null ? null : Math.round(n * 1000) / 1000);
  return { ...row, lat: round(row.lat), lng: round(row.lng) };
}
