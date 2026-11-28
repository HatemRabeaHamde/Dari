/**
 * How alike two listings are, from what a buyer usually decides on: the kind of home, the budget,
 * the place and the size. Pure functions, so the ranking is unit-tested without a database.
 */
export interface Comparable {
  ref: string;
  type: string;
  cityId: string;
  priceEur: number;
  beds: number | null;
  lat: number | null;
  lng: number | null;
  features: string[];
}

/** A candidate must reach this score to be shown as "similar"; below it the page shows other homes instead. */
export const SIMILAR_THRESHOLD = 4;
/** Prices within ±40% of the opened home count as the same budget, closer scores higher. */
export const PRICE_BAND = 0.4;
const NEARBY_KM = 15;

export function similarity(base: Comparable, other: Comparable): number {
  let score = 0;
  if (other.type === base.type) score += 3;
  if (other.cityId === base.cityId) score += 2;

  const priceGap = Math.abs(other.priceEur - base.priceEur) / (base.priceEur * PRICE_BAND);
  score += 3 * Math.max(0, 1 - priceGap);

  if (base.beds !== null && other.beds !== null && Math.abs(other.beds - base.beds) <= 1) score += 1;

  const km = distanceKm(base, other);
  if (km !== null && km <= NEARBY_KM) score += 1;

  const mine = new Set(base.features.map((f) => f.toLowerCase()));
  const shared = other.features.filter((f) => mine.has(f.toLowerCase())).length;
  score += Math.min(shared, 3) * 0.5;

  return Math.round(score * 100) / 100;
}

/** The best matches above the threshold, most alike first (cheaper gap breaks ties). */
export function pickSimilar<T extends Comparable>(base: Comparable, candidates: T[], limit: number): T[] {
  return candidates
    .filter((c) => c.ref !== base.ref)
    .map((c) => ({ c, score: similarity(base, c) }))
    .filter(({ score }) => score >= SIMILAR_THRESHOLD)
    .sort((a, b) => b.score - a.score || Math.abs(a.c.priceEur - base.priceEur) - Math.abs(b.c.priceEur - base.priceEur))
    .slice(0, limit)
    .map(({ c }) => c);
}

function distanceKm(a: Comparable, b: Comparable): number | null {
  if (a.lat === null || a.lng === null || b.lat === null || b.lng === null) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
