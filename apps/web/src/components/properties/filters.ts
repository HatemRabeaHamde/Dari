/** Quick price ranges in the price panel; values are "min-max" in euros (empty side = open). */
export const PRICE_RANGES = ["-200000", "200000-400000", "400000-700000", "700000-"] as const;
/** The price slider runs from 0 to this; the top end means "no maximum". */
export const PRICE_SLIDER_MAX = 1_500_000;
export const PRICE_STEP = 10_000;
export const TYPES = ["apartment", "villa", "riad", "house", "land"] as const;
export const SORTS = ["newest", "price_asc", "price_desc"] as const;
export const PAGE_STEP = 8;

export const kEur = (n: number) => (n >= 1_000_000 ? `€${+(n / 1_000_000).toFixed(2)}M` : n >= 1000 ? `€${Math.round(n / 1000)}k` : `€${n}`);

/**
 * "150000-450000" → { min: 150000, max: 450000 }. Anything that isn't a whole number of euros is ignored
 * and the sides are swapped if reversed, so a hand-edited URL can never make the API answer 400.
 */
export function parseRange(range: string | undefined): { min?: number; max?: number } {
  const [a = "", b = ""] = (range ?? "").split("-");
  const num = (v: string) => (/^\d{1,9}$/.test(v) && Number(v) > 0 ? Number(v) : undefined);
  const min = num(a);
  const max = num(b);
  return min !== undefined && max !== undefined && min > max ? { min: max, max: min } : { min, max };
}

/** Label for a price range: "€150k – €450k", "Up to €200k" (upTo text from the page's locale), "€700k+". */
export function rangeLabel(range: string, any: string, upTo = (price: string) => `< ${price}`) {
  const { min, max } = parseRange(range);
  // Each amount is isolated (U+2068…U+2069) so "€200k" keeps its order inside Arabic text.
  const amount = (n: number) => `\u2068${kEur(n)}\u2069`;
  if (min !== undefined && max !== undefined) return `${amount(min)} – ${amount(max)}`;
  if (max !== undefined) return upTo(amount(max));
  if (min !== undefined) return `${amount(min)}+`;
  return any;
}

/** URL params the page understands; everything else is dropped. */
export const PARAMS = ["city", "type", "price", "beds", "sort", "show", "view", "bbox"] as const;
export type SearchState = Partial<Record<(typeof PARAMS)[number], string>>;

export function pick(sp: Record<string, string | string[] | undefined>): SearchState {
  const out: SearchState = {};
  for (const k of PARAMS) {
    const v = sp[k];
    if (typeof v === "string" && v) out[k] = v;
  }
  return out;
}

export function href(state: SearchState, change: SearchState = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...state, ...change })) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/properties?${s}` : "/properties";
}

/** Turns page params into the API's query string. */
export function apiQuery(state: SearchState, pageSize: number) {
  const q = new URLSearchParams({ pageSize: String(pageSize) });
  if (state.city) q.set("city", state.city);
  if (state.type) q.set("type", state.type);
  if (state.beds) q.set("beds", state.beds);
  if (state.sort && (SORTS as readonly string[]).includes(state.sort)) q.set("sort", state.sort);
  if (state.bbox) q.set("bbox", state.bbox);
  const { min, max } = parseRange(state.price);
  if (min !== undefined) q.set("minPrice", String(min));
  if (max !== undefined) q.set("maxPrice", String(max));
  return q;
}
