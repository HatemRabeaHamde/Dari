"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { announceSession } from "@/components/HeaderAccount";
import { joinPhone, PhoneField, useDefaultPhoneCode } from "@/components/ui/PhoneField";
import { reserveUnit, type ReserveOutcome } from "../reservation-actions";

/** Figma 2.4, left column: who reserves, how payment works, and the confirm button. */
export function ReserveForm({ projectSlug, unitCode, clientName, advisor }: { projectSlug: string; unitCode: string; clientName: string; advisor: string }) {
  const t = useTranslations("Reserve");
  const router = useRouter();
  const [code, setCode] = useState(useDefaultPhoneCode());
  const [number, setNumber] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Exclude<ReserveOutcome, { ok: true }>["error"] | null>(null);
  const label = "text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700";

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const outcome = await reserveUnit({ projectSlug, unitCode, phone: joinPhone(code, number) });
    if (outcome.ok) {
      announceSession();
      router.push(`/off-plan/${projectSlug}?reserved=${outcome.reservation.id}` as never);
      return;
    }
    setPending(false);
    if (outcome.error === "signedOut") return router.push(`/off-plan/${projectSlug}?unit=${unitCode}` as never);
    setError(outcome.error);
  }

  return (
    <form onSubmit={confirm} className="mt-8 space-y-5" aria-busy={pending}>
      <div className="grid gap-5 rounded-[20px] border border-sand-300 bg-white p-5 sm:grid-cols-2">
        <div>
          <p className={label}>{t("yourName")}</p>
          <p className="mt-2 font-semibold text-navy-800">{clientName}</p>
        </div>
        <div>
          <label htmlFor="reserve-phone" className={label}>{t("whatsapp")}</label>
          <PhoneField id="reserve-phone" code={code} number={number} onCode={setCode} onNumber={setNumber} codeLabel={t("countryCode")} />
        </div>
      </div>

      <div className="rounded-[20px] border border-gold-300 bg-ivory-50 p-6">
        <h2 className="font-display text-[22px] text-navy-800">{t("howTitle")}</h2>
        <ol className="mt-3 list-decimal space-y-1.5 ps-5 text-[15px] text-navy-800 marker:text-stone-600">
          <li>{t("how1")}</li>
          <li>{t("how2", { advisor })}</li>
          <li>{t("how3")}</li>
        </ol>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{t(`error.${error}`)}</p>}
      <button type="submit" disabled={pending} className="h-14 w-full rounded-full bg-navy-800 text-[16px] font-semibold text-white transition-colors hover:bg-navy-900 disabled:opacity-60">
        {pending ? t("confirming") : t("confirm")}
      </button>
      <p className="text-center text-[13px] text-stone-600">{t("nothingToPay")}</p>
    </form>
  );
}
