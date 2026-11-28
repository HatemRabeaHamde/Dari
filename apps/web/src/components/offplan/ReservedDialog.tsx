"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { ReservationDto } from "@dari/shared";
import { Link } from "@/i18n/navigation";
import { waLink, WhatsAppGlyph } from "@/components/MarketingDesign";
import { Modal } from "@/components/ui/Modal";
import { getMyReservation, requestCall } from "@/app/[locale]/off-plan/[slug]/reservation-actions";

/**
 * Figma 2.5 "Reserved": opens on the project page after confirming (?reserved=<id>). Reads the URL after
 * hydration, so the project page itself stays static; closing removes the parameter.
 */
export function ReservedDialog() {
  const t = useTranslations("Reserve");
  const [reservation, setReservation] = useState<ReservationDto | null>(null);
  const [call, setCall] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("reserved");
    if (id) void getMyReservation(id).then(setReservation);
  }, []);

  const close = () => {
    setReservation(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("reserved");
    window.history.replaceState(null, "", url);
  };

  const r = reservation;
  const advisor = r?.advisor?.name ?? t("yourAdvisor");
  return (
    <Modal open={Boolean(r)} onClose={close} labelledBy="reserved-heading">
      {r && (
        <div className="text-center">
          <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
          <span aria-hidden="true" className="mx-auto mt-4 grid size-16 place-items-center rounded-full bg-gold-300 text-3xl text-navy-800">✓</span>
          <h2 id="reserved-heading" className="font-display mt-5 text-[clamp(24px,4.5vw,30px)] leading-tight">{t("reservedTitle", { code: r.unit.code })}</h2>
          <p className="mt-2 text-sm text-stone-600">{t("reservedIntro")}</p>

          <div className="mt-6 rounded-[16px] border border-gold-300 bg-ivory-50 p-5 text-start">
            <p className="text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">{t("next")}</p>
            <p className="mt-2 text-sm leading-relaxed text-navy-800">{t("nextBody", { advisor })}</p>
            {call === "sent" ? (
              <p role="status" className="mt-3 text-sm font-semibold text-[#13753a]">✓ {t("callRequested")}</p>
            ) : (
              <button type="button" disabled={call === "sending"} onClick={async () => { setCall("sending"); setCall((await requestCall(r.id)) ? "sent" : "failed"); }}
                className="mt-3 text-sm font-semibold text-gold-700 hover:underline disabled:opacity-60">
                {t("requestCall")} <span className="inline-block rtl:rotate-180">→</span>
              </button>
            )}
            {call === "failed" && <p role="alert" className="mt-1 text-xs text-red-700">{t("error.unavailable")}</p>}
          </div>

          <a href={waLink(`Hello Dari, I reserved unit ${r.unit.code} at ${r.project.name}.`)} target="_blank" rel="noreferrer"
            className="mt-6 flex h-[52px] items-center justify-center gap-2.5 rounded-full bg-whatsapp font-semibold text-white transition-colors hover:bg-whatsapp-hover">
            <WhatsAppGlyph size={20} /> {t("openWhatsApp")}
          </a>
          <Link href="/account" className="mt-3 flex h-[52px] items-center justify-center rounded-full border border-navy-800 font-semibold text-navy-800 hover:bg-ivory-50">{t("dashboard")}</Link>
          <p className="mt-4 text-xs text-stone-600">{t("savedNote")}</p>
        </div>
      )}
    </Modal>
  );
}
