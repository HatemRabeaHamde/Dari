import { createLeadSchema, type CreateLeadInput } from "@dari/shared";

export type LeadResult = { ok: true; id: string } | { ok: false; reason: "invalid" | "no_contact" | "too_many" | "failed" };

/** Sends a public form to POST /api/leads. Validates with the same schema the API uses. */
export async function submitLead(input: CreateLeadInput): Promise<LeadResult> {
  const parsed = createLeadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  if (!parsed.data.phone && !parsed.data.email) return { ok: false, reason: "no_contact" };

  try {
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    if (res.ok) return { ok: true, id: ((await res.json()) as { id: string }).id };
    if (res.status === 429) return { ok: false, reason: "too_many" };
    if (res.status === 400) return { ok: false, reason: "invalid" };
    if (res.status === 422) return { ok: false, reason: "no_contact" };
    return { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
