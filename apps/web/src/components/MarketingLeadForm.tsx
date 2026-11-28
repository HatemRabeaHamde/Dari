"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { submitLead, type LeadResult } from "@/lib/leads";

export function MarketingLeadForm({ kind, source, className, successTitle, successBody, children }: {
  kind: "sell_request" | "partner_application" | "quote_request";
  source: string;
  className: string;
  successTitle: string;
  successBody: string;
  children: ReactNode;
}) {
  const t = useTranslations("Forms");
  const [state, setState] = useState<"idle" | "sending" | LeadResult>("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim() || undefined;
    const payload = Object.fromEntries(
      [...new Set(data.keys())]
        .filter((key) => !["name", "phone", "email", "message"].includes(key))
        .map((key) => [key, key === "services" ? data.getAll(key) : read(key)]),
    );
    setState("sending");
    setState(await submitLead({
      kind, source, payload, name: read("name"), phone: read("phone"),
      email: read("email"), message: read("message"),
    }));
  }

  if (typeof state === "object" && state.ok) {
    return <section className={className} role="status">
      <h2 className="font-display text-[30px]">{successTitle}</h2>
      <p className="mt-2 text-stone-600">{successBody}</p>
    </section>;
  }

  return (
    <form className={className} onSubmit={submit} aria-busy={state === "sending"}>
      <fieldset disabled={state === "sending"} className="min-w-0 disabled:opacity-70">
        {children}
      </fieldset>
      {state === "sending" && <p role="status" className="mt-3 text-sm">{t("sending")}</p>}
      {typeof state === "object" && !state.ok && <p role="alert" className="mt-3 text-sm text-red-700">{t(`error.${state.reason}`)}</p>}
    </form>
  );
}
