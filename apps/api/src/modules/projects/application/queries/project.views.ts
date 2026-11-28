import type { Prisma } from '../../../../generated/prisma/client.js';

export const projectCardInclude = {
  city: true,
  developer: { select: { name: true, checkedAt: true } },
  units: { select: { status: true, priceEur: true, bedrooms: true } },
} satisfies Prisma.ProjectInclude;

export const projectDetailInclude = {
  city: true,
  developer: { select: { name: true, checkedAt: true } },
  units: { orderBy: { code: 'asc' } },
  paymentSteps: { orderBy: { position: 'asc' } },
  progressUpdates: { orderBy: { createdAt: 'desc' }, take: 10 },
} satisfies Prisma.ProjectInclude;

type CardRow = Prisma.ProjectGetPayload<{ include: typeof projectCardInclude }>;
export type ProjectDetailView = Prisma.ProjectGetPayload<{ include: typeof projectDetailInclude }> & { stats: UnitStats };

export interface UnitStats {
  unitsTotal: number;
  unitsLeft: number;
  fromPriceEur: number | null;
  bedrooms: { min: number; max: number } | null;
}
export type ProjectCard = Omit<CardRow, 'units'> & { stats: UnitStats };

export function unitStats(units: { status: string; priceEur: number; bedrooms: number }[]): UnitStats {
  const available = units.filter((u) => u.status === 'available');
  const beds = units.map((u) => u.bedrooms);
  return {
    unitsTotal: units.length,
    unitsLeft: available.length,
    fromPriceEur: available.length ? Math.min(...available.map((u) => u.priceEur)) : null,
    bedrooms: beds.length ? { min: Math.min(...beds), max: Math.max(...beds) } : null,
  };
}

export function toCard({ units, ...row }: CardRow): ProjectCard {
  return { ...row, stats: unitStats(units) };
}

/** "Q4 2027" → 20274, so quarters sort in time order. */
export const quarterKey = (q: string) => {
  const m = /^Q([1-4]) (\d{4})$/.exec(q);
  return m ? Number(m[2]) * 10 + Number(m[1]) : Number.MAX_SAFE_INTEGER;
};
