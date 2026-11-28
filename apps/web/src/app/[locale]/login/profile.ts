import { cookies } from "next/headers";
import { authUserSchema } from "@dari/shared";
import { visitorFetch } from "@/lib/server-api";

export async function getClientProfile() {
  const token = (await cookies()).get("dari_client")?.value;
  if (!token) return null;
  const response = await visitorFetch("/auth/me", { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  if (!response?.ok) return null;
  const profile = authUserSchema.safeParse(await response.json());
  return profile.success && profile.data.role === "client" ? profile.data : null;
}
