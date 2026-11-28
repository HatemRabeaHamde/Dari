"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { visitorFetch } from "@/lib/server-api";
import { authSessionSchema, emailChallengeSchema, requestEmailCodeSchema, verifyEmailCodeSchema } from "@dari/shared";

type ErrorKey = "invalidName" | "invalidEmail" | "invalidCode" | "rateLimited" | "unavailable";
export type EmailLoginState = { email?: string; name?: string; challengeId?: string; resendAt?: number; error?: ErrorKey; signedIn?: boolean };

async function authRequest(path: string, payload: unknown) {
  return visitorFetch(`/auth/email/${path}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
  }).catch(() => null);
}

export async function emailLogin(state: EmailLoginState, data: FormData): Promise<EmailLoginState> {
  const action = data.get("action");
  if (action === "change") return {};
  const locale = await getLocale();

  if (!state.challengeId || action === "resend") {
    const name = state.challengeId ? state.name : data.get("name")?.toString().trim();
    if (name !== undefined && (name.length < 2 || name.length > 100)) return { error: "invalidName" };
    const input = requestEmailCodeSchema.safeParse({ email: state.challengeId ? state.email : data.get("email"), locale });
    if (!input.success) return { error: "invalidEmail" };
    const response = await authRequest("request", input.data);
    if (response?.status === 429) return { ...state, error: "rateLimited" };
    if (!response?.ok) return { ...state, error: "unavailable" };
    const challenge = emailChallengeSchema.parse(await response.json());
    return { email: input.data.email, name, challengeId: challenge.challengeId, resendAt: Date.now() + 60_000 };
  }

  const input = verifyEmailCodeSchema.safeParse({ challengeId: state.challengeId, code: data.get("code"), name: state.name });
  if (!input.success) return { ...state, error: "invalidCode" };
  const response = await authRequest("verify", input.data);
  if (response?.status === 401) return { ...state, error: "invalidCode" };
  if (response?.status === 429) return { ...state, error: "rateLimited" };
  if (!response?.ok) return { ...state, error: "unavailable" };

  const { accessToken, expiresIn } = authSessionSchema.parse(await response.json());
  (await cookies()).set("dari_client", accessToken, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: expiresIn,
  });
  // A cookie mutation rerenders the active route and parallel slot, including the dialog.
  // `signedIn` lets a form used elsewhere (the booking dialog) move on to its next step.
  return { signedIn: true };
}

export async function signOutClient() {
  (await cookies()).delete("dari_client");
  redirect(`/${await getLocale()}/login`);
}
