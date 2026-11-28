import { headers } from "next/headers";

/**
 * Calls from this server (pages, server actions) to the API. Server-only: it reads the request headers.
 *
 * Every call carries INTERNAL_API_KEY so the API does not count the whole site as one visitor. Calls made
 * for a visitor (sign-in, staff changes) also pass that visitor's address, so their own limits still apply.
 */
export const API_BASE = process.env.API_INTERNAL_URL ?? "http://localhost:4000/api";

export const INTERNAL_KEY_HEADER = "x-dari-internal-key";
export const CLIENT_IP_HEADER = "x-dari-client-ip";

/** Just the key: for reads that render a page (not limited by the API). */
export function internalHeaders(): Record<string, string> {
  const key = process.env.INTERNAL_API_KEY;
  return key ? { [INTERNAL_KEY_HEADER]: key } : {};
}

/** The key plus the visitor's address: for anything a visitor triggers. */
export async function visitorHeaders(): Promise<Record<string, string>> {
  const h = await headers();
  // Caddy sets X-Forwarded-For to the visitor; the last entry is the one our proxy added.
  const ip = h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || h.get("x-real-ip") || "";
  return { ...internalHeaders(), ...(ip && { [CLIENT_IP_HEADER]: ip }) };
}

/** fetch() against the API on behalf of the current visitor. */
export async function visitorFetch(path: string, init: RequestInit = {}) {
  const merged = new Headers(init.headers);
  for (const [k, v] of Object.entries(await visitorHeaders())) merged.set(k, v);
  return fetch(`${API_BASE}${path}`, { cache: "no-store", ...init, headers: merged });
}
