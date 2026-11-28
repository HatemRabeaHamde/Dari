"use server";

import { cookies } from "next/headers";
import type { ReservationDto, ViewingDto } from "@dari/shared";
import { visitorFetch } from "@/lib/server-api";
import { getClientProfile } from "./profile";

export type HeaderSession = { client: { name: string | null; email: string | null } | null; openViewings: number };

/**
 * The signed-in client for the header (name, and the bell's count of open viewings).
 * Called from the browser after load, so pages stay static and cacheable for everyone.
 */
export async function getHeaderSession(): Promise<HeaderSession> {
  const client = await getClientProfile();
  if (!client) return { client: null, openViewings: 0 };
  const token = (await cookies()).get("dari_client")?.value;
  const auth = { headers: { authorization: `Bearer ${token}` } };
  const [v, r] = await Promise.all([visitorFetch("/me/viewings", auth).catch(() => null), visitorFetch("/me/reservations", auth).catch(() => null)]);
  const viewings = v?.ok ? ((await v.json()) as ViewingDto[]) : [];
  const reservations = r?.ok ? ((await r.json()) as ReservationDto[]) : [];
  return {
    client: { name: client.name, email: client.email },
    // The bell counts what is still in progress: open viewings and reservations waiting for the deposit.
    openViewings: viewings.filter((x) => x.status === "requested" || x.status === "confirmed").length + reservations.filter((x) => x.status === "pending_deposit").length,
  };
}
