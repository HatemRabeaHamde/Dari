import { cookies } from "next/headers";
import { visitorFetch } from "@/lib/server-api";

export const staffCookie = "dari_staff";

export async function staffRequest(path: string, options?: RequestInit) {
  const token = (await cookies()).get(staffCookie)?.value;
  if (!token) return null;
  const headers = new Headers(options?.headers);
  headers.set("authorization", `Bearer ${token}`);
  return visitorFetch(path, { ...options, headers });
}
