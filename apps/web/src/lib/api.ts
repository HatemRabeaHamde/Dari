import type { PROPERTY_TYPES } from "@dari/shared";

const BASE = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export type Localized = Record<string, string>;
export interface City { id: string; slug: string; name: Localized }
export interface Media { id: string; url: string; kind: string; posterUrl?: string | null }
export interface Property {
  id: string; ref: string; type: string; status: string;
  title: Localized; description: Localized;
  city: City; district: string | null;
  priceEur: number; beds: number | null; baths: number | null;
  areaM2: number | null; plotM2: number | null; features: string[];
  lat: number | null; lng: number | null;
  builtYear?: number | null; locationNote?: Localized | null;
  media: Media[]; createdAt: string;
}
export type PropertyTypeSummary = Record<(typeof PROPERTY_TYPES)[number], { count: number; photo: string | null }>;
export interface PropertyList { total: number; page: number; pageSize: number; items: Property[] }

export interface Project {
  id: string; slug: string; name: string; city: City; district: string | null;
  description: Localized; deliveryQuarter: string; progressPct: number; depositPct: number;
  coverUrl: string | null; videoUrl: string | null; photos: string[];
  developer: { name: string; checkedAt: string | null };
  stats: { unitsTotal: number; unitsLeft: number; fromPriceEur: number | null; bedrooms: { min: number; max: number } | null };
}
export interface ProjectDetail extends Project {
  units: { id: string; code: string; bedrooms: number; sizeM2: number; floor: number; view: string | null; priceEur: number; status: string }[];
  paymentSteps: { id: string; label: string; pct: number; due: string }[];
  progressUpdates: { id: string; pct: number; note: string | null; createdAt: string }[];
}

/**
 * Server-side reads for rendering pages. They carry INTERNAL_API_KEY (server only; undefined in the browser)
 * so the API does not rate limit the whole site as one visitor. Every read is cached by Next per URL and
 * dropped early by updateTag() when staff change a listing (see admin/actions.ts).
 */
async function get<T>(path: string, policy: { seconds: number; tag: string }): Promise<T | null> {
  const key = process.env.INTERNAL_API_KEY;
  const res = await fetch(`${BASE}${path}`, {
    headers: key ? { "x-dari-internal-key": key } : undefined,
    next: { revalidate: policy.seconds, tags: [policy.tag] },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status} ${path}`);
  return res.json() as Promise<T>;
}

/**
 * For the parts of a page that can go without their data (similar homes, featured rows, counts):
 * if the API fails, the section shows its fallback instead of taking the whole page down.
 */
export async function orFallback<T, F>(read: Promise<T | null>, fallback: F): Promise<T | F> {
  try {
    return (await read) ?? fallback;
  } catch (error) {
    console.error("[api] section rendered without data:", error instanceof Error ? error.message : error);
    return fallback;
  }
}

const propertiesCache = { seconds: 60, tag: "public-properties" };
/** Filtered lists: many distinct URLs, each kept for a shorter time. */
const filteredCache = { seconds: 30, tag: "public-properties" };
const projectsCache = { seconds: 60, tag: "public-projects" };

export const api = {
  properties: (qs: URLSearchParams) => get<PropertyList>(`/properties?${qs}`, qs.size === 0 ? propertiesCache : filteredCache),
  featuredProperties: (kind: "featured" | "hero") =>
    get<PropertyList>(`/properties?sort=${kind}&pageSize=${kind === "hero" ? 4 : 6}`, propertiesCache),
  propertyTypeSummary: () => get<PropertyTypeSummary>("/properties/type-summary", propertiesCache),
  property: (ref: string) => get<Property>(`/properties/${encodeURIComponent(ref)}`, propertiesCache),
  /** Homes like this one (kind, budget, place, size), then other homes filling up to `limit`. */
  similarProperties: (ref: string, limit = 3) =>
    get<{ similar: Property[]; others: Property[] }>(`/properties/${encodeURIComponent(ref)}/similar?limit=${limit}`, propertiesCache),
  projects: (qs: URLSearchParams) => get<Project[]>(`/projects?${qs}`, projectsCache),
  project: (slug: string) => get<ProjectDetail>(`/projects/${encodeURIComponent(slug)}`, projectsCache),
  cities: () => get<City[]>("/cities", { seconds: 3600, tag: "public-cities" }),
};

export const tr = (v: Localized | undefined, locale: string) => v?.[locale] ?? v?.en ?? "";
export const eur = (n: number) => new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
