import { describe, expect, it } from 'vitest';
import { pickSimilar, similarity, type Comparable } from './similarity.js';

const home = (over: Partial<Comparable>): Comparable => ({
  ref: 'DR-1', type: 'apartment', cityId: 'casa', priceEur: 300_000, beds: 3, lat: 33.59, lng: -7.66, features: ['Sea view', 'Parking'], ...over,
});
const base = home({});

describe('similarity', () => {
  it('scores the same kind of home, in the same city and budget, highest', () => {
    const twin = home({ ref: 'DR-2' });
    const villaElsewhere = home({ ref: 'DR-3', type: 'villa', cityId: 'rak', priceEur: 900_000, beds: 6, lat: 31.6, lng: -8, features: [] });
    expect(similarity(base, twin)).toBeGreaterThan(similarity(base, villaElsewhere));
    expect(similarity(base, villaElsewhere)).toBe(0);
  });

  it('gives no budget points once the price is 40% away', () => {
    const far = home({ ref: 'DR-2', priceEur: 420_000 });
    const near = home({ ref: 'DR-3', priceEur: 330_000 });
    expect(similarity(base, near) - similarity(base, far)).toBeCloseTo(2.25);
  });

  it('copes with listings that have no location or bedrooms', () => {
    expect(() => similarity(base, home({ ref: 'DR-2', lat: null, lng: null, beds: null }))).not.toThrow();
  });
});

describe('pickSimilar', () => {
  it('keeps only real matches, best first, never the home itself', () => {
    const sameTypeOtherCity = home({ ref: 'A', cityId: 'rak', priceEur: 250_000, beds: 2, lat: 31.6, lng: -8, features: ['Parking'] });
    const twin = home({ ref: 'B', priceEur: 310_000 });
    const unrelated = home({ ref: 'C', type: 'riad', cityId: 'fes', priceEur: 600_000, beds: 6, lat: 34, lng: -5, features: [] });
    expect(pickSimilar(base, [unrelated, sameTypeOtherCity, base, twin], 3).map((h) => h.ref)).toEqual(['B', 'A']);
  });

  it('returns nothing when no listing is close enough', () => {
    expect(pickSimilar(base, [home({ ref: 'C', type: 'riad', cityId: 'fes', priceEur: 900_000, beds: 6, lat: 34, lng: -5, features: [] })], 3)).toEqual([]);
  });
});
