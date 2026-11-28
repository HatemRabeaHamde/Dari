"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { announceSession } from "@/components/HeaderAccount";
import { cancelMyReservation } from "@/app/[locale]/off-plan/[slug]/reservation-actions";

/** Free cancellation from the dashboard, after a confirm prompt. */
export function CancelReservation({ id }: { id: string }) {
  const t = useTranslations("Reserve");
  const router = useRouter();
  const [state, setState] = useState<"idle" | "pending" | "error" | "windowOver">("idle");

  async function cancel() {
    if (!window.confirm(t("cancelConfirm"))) return;
    setState("pending");
    const outcome = await cancelMyReservation(id);
    if (outcome.ok) {
      announceSession();
      router.refresh();
      return;
    }
    setState(outcome.error === "windowOver" ? "windowOver" : "error");
  }

  return (
    <div>
      <button type="button" onClick={cancel} disabled={state === "pending"} className="text-sm font-semibold text-navy-800 underline underline-offset-4 hover:text-gold-700 disabled:opacity-60">
        {state === "pending" ? t("cancelling") : t("cancel")}
      </button>
      {state === "windowOver" && <p role="alert" className="mt-1 text-xs text-red-700">{t("error.windowOver")}</p>}
      {state === "error" && <p role="alert" className="mt-1 text-xs text-red-700">{t("error.unavailable")}</p>}
    </div>
  );
}
