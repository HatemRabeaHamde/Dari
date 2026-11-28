"use server";

import { cookies } from "next/headers";
import { requestViewingSchema, type RequestViewingResult } from "@dari/shared";
import { visitorFetch } from "@/lib/server-api";
import { getClientProfile } from "../../login/profile";

export type BookingSession = { client: { name: string | null; email: string | null } | null };
export type BookingOutcome = { ok: true; result: RequestViewingResult } | { ok: false; error: "invalidPhone" | "signedOut" | "gone" | "tooMany" | "unavailable" };

/** Who is booking: read when the dialog opens, so the property page itself stays cacheable. */
export async function getBookingSession(): Promise<BookingSession> {
  const client = await getClientProfile();
  return { client: client ? { name: client.name, email: client.email } : null };
}

/** POST /viewings as the signed-in client. The client's token stays in its httpOnly cookie. */
export async function bookViewing(input: { propertyRef: string; phone: string; note?: string }): Promise<BookingOutcome> {
  const parsed = requestViewingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.some((i) => i.path[0] === "phone") ? "invalidPhone" : "unavailable" };
  const token = (await cookies()).get("dari_client")?.value;
  if (!token) return { ok: false, error: "signedOut" };

  const res = await visitorFetch("/viewings", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify(parsed.data),
  }).catch(() => null);
  if (!res) return { ok: false, error: "unavailable" };
  if (res.ok) return { ok: true, result: (await res.json()) as RequestViewingResult };
  if (res.status === 401 || res.status === 403) return { ok: false, error: "signedOut" };
  if (res.status === 404 || res.status === 422) return { ok: false, error: "gone" };
  if (res.status === 429) return { ok: false, error: "tooMany" };
  if (res.status === 400) return { ok: false, error: "invalidPhone" };
  return { ok: false, error: "unavailable" };
}
