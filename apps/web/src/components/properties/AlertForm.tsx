"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { submitLead, type LeadResult } from "@/lib/leads";

/** Figma 1.4 "Get new homes in Marrakech on WhatsApp": an `alert` lead carrying the current filters. */
export function AlertForm({ title, filters, className = "mt-16 bg-ivory-100" }: { title: string; filters: Record<string, string>; className?: string }) {
  const t = useTranslations("Properties");
  const forms = useTranslations("Forms");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "sending" | LeadResult>("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setState(await submitLead({ kind: "alert", phone: phone.trim() || undefined, source: "properties", payload: filters }));
  }

  const done = typeof state === "object" && state.ok;
  const error = typeof state === "object" && !state.ok ? forms(`error.${state.reason}`) : null;
  return (
    <section className={`${className} flex flex-col gap-6 rounded-[28px] p-7 md:flex-row md:items-center md:justify-between md:p-9`}>
      <div>
        <h2 className="font-display text-[clamp(22px,2.4vw,30px)] text-navy-800">{title}</h2>
        <p className="mt-1 text-stone-600">{t("alertBody")}</p>
      </div>
      {done ? (
        <p role="status" className="font-semibold text-navy-800">✓ {forms("alertSent")}</p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="w-full md:w-auto">
          <div className="flex gap-2.5">
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+31 6 …" aria-label="WhatsApp"
              className="h-[52px] min-w-0 flex-1 rounded-full border border-sand-300 bg-white px-6 outline-none md:w-[260px]" />
            <button disabled={state === "sending"} className="h-[52px] shrink-0 rounded-full bg-navy-800 px-7 font-semibold text-white disabled:opacity-60">
              {state === "sending" ? forms("sending") : t("notify")}
            </button>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        </form>
      )}
    </section>
  );
}
