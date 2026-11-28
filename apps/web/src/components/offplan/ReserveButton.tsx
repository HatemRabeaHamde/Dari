"use client";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { EmailLoginForm } from "@/app/[locale]/login/EmailLoginForm";
import { getBookingSession } from "@/app/[locale]/properties/[ref]/booking-actions";
import { announceSession } from "@/components/HeaderAccount";
import { Modal, SubjectCard } from "@/components/ui/Modal";

export interface ReservableUnitCard {
  projectSlug: string;
  projectName: string;
  photo: string | null;
  code: string;
  summary: string; // "2 bed · 96 m² · €145,000"
}

/**
 * "Reserve a unit" (Figma 2.3): signed in, it goes straight to the confirmation page (2.4);
 * signed out, it first asks for a free account in a dialog that names the unit.
 */
export function ReserveButton({ unit, className, children }: { unit: ReservableUnitCard; className: string; children: ReactNode }) {
  const t = useTranslations("Reserve");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const target = `/off-plan/${unit.projectSlug}/reserve?unit=${encodeURIComponent(unit.code)}`;

  async function start() {
    setChecking(true);
    const { client } = await getBookingSession().catch(() => ({ client: null }));
    setChecking(false);
    if (client) router.push(target as never);
    else setOpen(true);
  }

  return (
    <>
      <button type="button" onClick={start} disabled={checking} aria-busy={checking} className={className}>{children}</button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy="auth-heading">
        <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
        <div className="mt-4">
          <EmailLoginForm
            heading={{ title: t("signinTitle"), intro: t("signinIntro") }}
            onSignedIn={() => {
              announceSession();
              setOpen(false);
              router.push(target as never);
            }}
          >
            <SubjectCard photo={unit.photo} title={`${unit.projectName} · ${unit.code}`} summary={unit.summary} />
          </EmailLoginForm>
        </div>
      </Modal>
    </>
  );
}
