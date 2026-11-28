"use server";

import { cookies } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { reserveUnitSchema, type ReservationDto } from "@dari/shared";
import { visitorFetch } from "@/lib/server-api";
import { getClientProfile } from "../../login/profile";

type Failure = "invalidPhone" | "signedOut" | "taken" | "gone" | "tooMany" | "unavailable" | "windowOver";
export type ReserveOutcome = { ok: true; reservation: ReservationDto } | { ok: false; error: Failure };

async function asClient(path: string, init: RequestInit = {}) {
  const token = (await cookies()).get("dari_client")?.value;
  if (!token) return "signedOut" as const;
  const headers = new Headers(init.headers);
  headers.set("authorization", `Bearer ${token}`);
  if (init.body) headers.set("content-type", "application/json");
  return visitorFetch(path, { ...init, headers }).catch(() => null);
}

/** POST /reservations as the signed-in client (Figma 2.4 "Confirm reservation"). */
export async function reserveUnit(input: { projectSlug: string; unitCode: string; phone: string }): Promise<ReserveOutcome> {
  const parsed = reserveUnitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.some((i) => i.path[0] === "phone") ? "invalidPhone" : "gone" };
  const res = await asClient("/reservations", { method: "POST", body: JSON.stringify(parsed.data) });
  if (res === "signedOut") return { ok: false, error: "signedOut" };
  if (!res) return { ok: false, error: "unavailable" };
  if (res.ok) {
    updateTag("public-projects"); // the unit now shows as reserved everywhere
    return { ok: true, reservation: (await res.json()) as ReservationDto };
  }
  if (res.status === 401 || res.status === 403) return { ok: false, error: "signedOut" };
  if (res.status === 404) return { ok: false, error: "gone" };
  if (res.status === 422) {
    const body = (await res.json().catch(() => ({}))) as { code?: string };
    return { ok: false, error: body.code === "reservation.unit_taken" ? "taken" : "gone" };
  }
  if (res.status === 429) return { ok: false, error: "tooMany" };
  if (res.status === 400) return { ok: false, error: "invalidPhone" };
  return { ok: false, error: "unavailable" };
}

/** The client's own reservation (2.5 dialog); null when it isn't theirs or they are signed out. */
export async function getMyReservation(id: string): Promise<ReservationDto | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const res = await asClient(`/me/reservations/${id}`);
  return res && res !== "signedOut" && res.ok ? ((await res.json()) as ReservationDto) : null;
}

/** Free cancellation from the dashboard. */
export async function cancelMyReservation(id: string): Promise<{ ok: true } | { ok: false; error: Failure }> {
  const res = await asClient(`/me/reservations/${encodeURIComponent(id)}/cancel`, { method: "POST", body: "{}" });
  if (res === "signedOut") return { ok: false, error: "signedOut" };
  if (!res) return { ok: false, error: "unavailable" };
  if (res.ok) {
    updateTag("public-projects");
    revalidatePath("/[locale]/account", "page");
    return { ok: true };
  }
  if (res.status === 422) return { ok: false, error: "windowOver" };
  return { ok: false, error: "unavailable" };
}

/** "Prefer a phone call? Request a call" (2.5): a request for the team, tied to the reservation. */
export async function requestCall(reservationId: string): Promise<boolean> {
  const client = await getClientProfile();
  if (!client?.email) return false;
  const res = await visitorFetch("/leads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      kind: "contact", name: client.name ?? undefined, email: client.email, source: "reservation",
      message: "Please call me about my reservation.", payload: { topic: "call", reservationId },
    }),
  }).catch(() => null);
  return Boolean(res?.ok);
}
