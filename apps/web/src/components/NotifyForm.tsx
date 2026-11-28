"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { submitLead, type LeadResult } from "@/lib/leads";

/** "New homes, on WhatsApp" signup in the footer. Stored as an `alert` lead. */
export function NotifyForm() {
  const t = useTranslations("Forms");
  const tf = useTranslations("Footer");
  const [phone, setPhone] = useState("");
  const [state, setState] = useState<"idle" | "sending" | LeadResult>("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setState(await submitLead({ kind: "alert", phone: phone.trim() || undefined, source: "footer" }));
  }

  if (typeof state === "object" && state.ok) {
    return <p role="status" className="mt-4 text-[15px] font-medium site-footer-notify-success">✓ {t("alertSent")}</p>;
  }
  const error = typeof state === "object" && !state.ok ? t(`error.${state.reason}`) : null;

  return (
    <>
      <form onSubmit={onSubmit} className="mt-4 flex max-w-[510px] gap-2.5" noValidate>
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+31 6 …" aria-label="WhatsApp" required
          className="h-[50px] min-w-0 flex-1 rounded-[25px] border px-6 text-[15px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 site-footer-notify-input" />
        <button disabled={state === "sending"} className="h-[50px] w-[120px] shrink-0 rounded-[25px] site-footer-notify-button text-[15px] font-semibold disabled:opacity-60 sm:w-[140px]">
          {state === "sending" ? t("sending") : tf("notify")}
        </button>
      </form>
      <p className={`mt-2.5 text-xs ${error ? "site-footer-notify-error" : "site-footer-muted"}`} role={error ? "alert" : undefined}>{error ?? tf("weekly")}</p>
    </>
  );
}
