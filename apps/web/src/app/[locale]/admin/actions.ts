"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { createPropertySchema, signInSchema, updateLeadSchema } from "@dari/shared";
import { visitorFetch } from "@/lib/server-api";
import { staffCookie, staffRequest } from "./session";

export async function signIn(_previous: string, data: FormData) {
  const input = signInSchema.safeParse({ email: data.get("email"), password: data.get("password") });
  if (!input.success) return "Enter your staff email and password.";
  let response: Response;
  try {
    response = await visitorFetch("/auth/sign-in", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input.data),
    });
  } catch {
    return "The sign-in service is unavailable. Try again shortly.";
  }
  if (response.status === 401) return "Invalid staff email or password.";
  if (response.status === 429) return "Too many attempts. Try again in a minute.";
  if (!response.ok) return "The sign-in service is unavailable. Try again shortly.";

  const { accessToken, expiresIn } = await response.json() as { accessToken: string; expiresIn: number };
  (await cookies()).set(staffCookie, accessToken, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: expiresIn,
  });
  redirect(`/${await getLocale()}/admin`);
}

export async function signOut() {
  (await cookies()).delete(staffCookie);
  redirect(`/${await getLocale()}/admin/sign-in`);
}

async function mutate(path: string, method: string, body?: unknown) {
  try {
    const response = await staffRequest(path, {
      method,
      ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
    if (!response || response.status === 401 || response.status === 403) {
      return { error: "Your staff session has expired. Sign in again." };
    }
    if (response.ok) return { response };
    if (response.status === 404) return { error: "This record is no longer available." };
    if (response.status === 422) {
      const data = await response.json() as { message?: string };
      return { error: data.message || "The requested change is unavailable." };
    }
    return { error: "The change could not be saved. Please try again." };
  } catch {
    return { error: "The API is unavailable. Please try again." };
  }
}

export async function saveProperty(id: string | null, _previous: string, data: FormData) {
  const string = (key: string) => String(data.get(key) ?? "").trim();
  const number = (key: string) => string(key) ? Number(string(key)) : undefined;
  const localized = (key: string) => Object.fromEntries(
    [...data.keys()].filter((field) => field.startsWith(key + "."))
      .map((field) => [field.slice(key.length + 1), string(field)])
      .filter(([, value]) => value.length > 0),
  );
  const draft = {
    type: string("type"), citySlug: string("citySlug"), district: string("district"),
    title: localized("title"), description: localized("description"), priceEur: number("priceEur"),
    beds: number("beds"), baths: number("baths"), areaM2: number("areaM2"), plotM2: number("plotM2"),
    features: string("features").split("\n").map((feature) => feature.trim()).filter(Boolean),
  };
  const parsed = createPropertySchema.safeParse(draft);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return `${issue.path.join(" ")}: ${issue.message}`;
  }

  const path = id ? `/admin/properties/${encodeURIComponent(id)}` : "/admin/properties";
  const result = await mutate(path, id ? "PATCH" : "POST", parsed.data);
  if (!result.response) return result.error ?? "Unable to save property.";
  const savedId = id ?? ((await result.response.json()) as { id: string }).id;
  revalidatePath("/[locale]/admin", "page");
  updateTag("public-properties");
  revalidatePath("/[locale]/admin/properties/[id]", "page");
  redirect(`/${await getLocale()}/admin/properties/${encodeURIComponent(savedId)}?saved=1`);
}

export async function changePropertyStatus(id: string, _previous: string, data: FormData) {
  const action = data.get("action");
  if (action !== "publish" && action !== "pause" && action !== "mark-sold") return "Choose a property action.";
  const result = await mutate(`/admin/properties/${encodeURIComponent(id)}/${action}`, "POST");
  if (!result.response) return result.error ?? "Unable to change status.";
  revalidatePath("/[locale]/admin", "page");
  updateTag("public-properties");
  revalidatePath("/[locale]/admin/properties/[id]", "page");
  redirect(`/${await getLocale()}/admin/properties/${encodeURIComponent(id)}?saved=1`);
}

export async function saveLead(id: string, _previous: string, data: FormData) {
  const parsed = updateLeadSchema.safeParse({ status: data.get("status"), staffNote: data.get("staffNote") });
  if (!parsed.success) return "Check the status and note, then try again.";
  const result = await mutate(`/admin/leads/${encodeURIComponent(id)}`, "PATCH", parsed.data);
  if (!result.response) return result.error ?? "Unable to save request.";
  revalidatePath("/[locale]/admin", "page");
  return "";
}

export async function uploadPropertyPhoto(id: string, _previous: string, data: FormData) {
  const photo = data.get("photo");
  if (!(photo instanceof File) || !photo.size) return "Choose a photo to upload.";
  if (photo.size > 15 * 1024 * 1024) return "Choose a photo under 15 MB.";

  const payload = new FormData();
  payload.set("photo", photo);
  let response: Response | null;
  try {
    response = await staffRequest(`/admin/properties/${encodeURIComponent(id)}/photos`, { method: "POST", body: payload });
  } catch {
    return "The API is unavailable. Please try again.";
  }
  if (!response || response.status === 401 || response.status === 403) return "Your staff session has expired. Sign in again.";
  if (response.status === 413) return "Choose a photo under 15 MB.";
  if (response.status === 415 || response.status === 503) {
    const error = await response.json().catch(() => null) as { message?: string } | null;
    return error?.message ?? "The photo could not be processed. Try a JPEG or PNG.";
  }
  if (!response.ok) return "The photo could not be uploaded.";
  updateTag("public-properties");
  revalidatePath("/[locale]/admin/properties/[id]", "page");
  redirect(`/${await getLocale()}/admin/properties/${encodeURIComponent(id)}?photo=1`);
}

export async function removePropertyPhoto(id: string, photoId: string) {
  const path = `/admin/properties/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`;
  const result = await mutate(path, "DELETE");
  if (!result.response) return result.error ?? "Unable to remove photo.";
  updateTag("public-properties");
  revalidatePath("/[locale]/admin/properties/[id]", "page");
  redirect(`/${await getLocale()}/admin/properties/${encodeURIComponent(id)}?photo=removed`);
}
