"use client";
import Image from "next/image";
import { useCallback, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { RequestViewingResult } from "@dari/shared";
import { Link } from "@/i18n/navigation";
import { waLink, WhatsAppGlyph } from "@/components/MarketingDesign";
import { EmailLoginForm } from "@/app/[locale]/login/EmailLoginForm";
import { announceSession } from "@/components/HeaderAccount";
import { Modal, SubjectCard } from "@/components/ui/Modal";
import { joinPhone, PhoneField, useDefaultPhoneCode } from "@/components/ui/PhoneField";
import { bookViewing, getBookingSession, type BookingOutcome } from "@/app/[locale]/properties/[ref]/booking-actions";

export interface BookingHome {
  ref: string;
  title: string;
  photo: string | null;
  summary: string; // "4 bed · 380 m² · €685,000"
}

type Step = "loading" | "signin" | "details" | "booked";

/**
 * "Book a video viewing" (Figma 1.6 → 1.7): signs the client in with an email code if needed,
 * asks for their WhatsApp number, books the viewing, then shows what happens next.
 * One button with its own Modal, so it can sit in the advisor card and in the phone bar.
 */
export function BookViewingButton({ home, className, children }: { home: BookingHome; className: string; children: ReactNode }) {
  const t = useTranslations("Booking");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("loading");
  const [result, setResult] = useState<RequestViewingResult | null>(null);

  const loadSession = useCallback(async () => {
    setStep("loading");
    const { client } = await getBookingSession();
    setStep(client ? "details" : "signin");
  }, []);

  const show = () => {
    setOpen(true);
    if (step !== "booked") void loadSession();
  };
  const card = <SubjectCard photo={home.photo} title={home.title} summary={home.summary} />;

  return (
    <>
      <button type="button" onClick={show} className={className}>{children}</button>
      <Modal open={open} onClose={() => setOpen(false)} labelledBy="auth-heading">
        {step === "booked" && result ? (
          <Booked home={home} result={result} onClose={() => setOpen(false)} />
        ) : (
          <>
            <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
            {step === "loading" && <p className="py-16 text-center text-sm text-stone-600" aria-live="polite">{t("loading")}</p>}
            {step === "signin" && (
              <div className="mt-4 space-y-5">
                <EmailLoginForm heading={{ title: t("signinTitle"), intro: t("signinIntro") }} onSignedIn={() => { setStep("details"); announceSession(); }}>
                  {card}
                </EmailLoginForm>
              </div>
            )}
            {step === "details" && (
              <Details card={card} home={home} onBooked={(r) => { setResult(r); setStep("booked"); announceSession(); }} onSignedOut={() => setStep("signin")} />
            )}
          </>
        )}
      </Modal>
    </>
  );
}

function Details({ card, home, onBooked, onSignedOut }: { card: ReactNode; home: BookingHome; onBooked: (r: RequestViewingResult) => void; onSignedOut: () => void }) {
  const t = useTranslations("Booking");
  const [code, setCode] = useState(useDefaultPhoneCode());
  const [number, setNumber] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<Exclude<BookingOutcome, { ok: true }>["error"] | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const outcome = await bookViewing({ propertyRef: home.ref, phone: joinPhone(code, number), note: note.trim() || undefined });
    setPending(false);
    if (outcome.ok) return onBooked(outcome.result);
    if (outcome.error === "signedOut") return onSignedOut();
    setError(outcome.error);
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-5" aria-busy={pending}>
      <div className="space-y-2 text-center">
        <h2 id="auth-heading" className="font-display text-[clamp(24px,4.5vw,28px)] leading-tight">{t("detailsTitle")}</h2>
        <p className="text-sm leading-relaxed text-stone-600">{t("detailsIntro")}</p>
      </div>
      {card}
      <div>
        <label htmlFor="booking-phone" className="text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">{t("whatsapp")}</label>
        <PhoneField id="booking-phone" code={code} number={number} onCode={setCode} onNumber={setNumber} codeLabel={t("countryCode")} />
      </div>
      <label className="block text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">{t("note")}
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder={t("notePlaceholder")}
          className="mt-2 w-full resize-none rounded-[12px] border border-sand-300 bg-ivory-50 px-4 py-3 text-[15px] font-normal normal-case tracking-normal text-navy-800 outline-none focus:border-navy-800" />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{t(`error.${error}`)}</p>}
      <button type="submit" disabled={pending} className="h-[52px] w-full rounded-full bg-navy-800 font-semibold text-white transition-colors hover:bg-navy-900 disabled:opacity-60">
        {pending ? t("booking") : t("book")}
      </button>
    </form>
  );
}

function Booked({ home, result, onClose }: { home: BookingHome; result: RequestViewingResult; onClose: () => void }) {
  const t = useTranslations("Booking");
  const advisor = result.viewing.advisor?.name ?? t("yourAdvisor");
  const steps = [["today", t("stepToday", { advisor })], ["onTheDay", t("stepOnTheDay")], ["after", t("stepAfter")]] as const;
  return (
    <div className="pt-2 text-center">
      <span aria-hidden="true" className="mx-auto grid size-16 place-items-center rounded-full bg-gold-300 text-3xl text-navy-800">✓</span>
      <h2 id="auth-heading" className="font-display mt-5 text-[clamp(26px,5vw,32px)] leading-tight">{t(result.alreadyRequested ? "alreadyTitle" : "bookedTitle")}</h2>
      <p className="mt-2 text-sm text-stone-600">{t("bookedIntro", { advisor })}</p>

      <div className="mt-7 text-start">
        <p className="text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">{t("next")}</p>
        <ol className="mt-3">
          {steps.map(([key, body], i) => (
            <li key={key} className="relative flex gap-4 pb-5 last:pb-0">
              {i < steps.length - 1 && <span aria-hidden="true" className="absolute start-[5px] top-4 h-[calc(100%-8px)] w-px bg-sand-300" />}
              <span aria-hidden="true" className={`relative mt-1.5 size-[11px] shrink-0 rounded-full ${i === 0 ? "bg-gold-500" : "bg-sand-300"}`} />
              <div>
                <p className="text-sm font-semibold">{t(`step.${key}`)}</p>
                <p className="mt-0.5 text-[13px] text-stone-600">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <a href={waLink(`Hello Dari, I booked a video viewing of ${home.title} (${home.ref}).`)} target="_blank" rel="noreferrer"
        className="mt-7 flex h-[52px] items-center justify-center gap-2.5 rounded-full bg-whatsapp font-semibold text-white transition-colors hover:bg-whatsapp-hover">
        <WhatsAppGlyph size={20} /> {t("openWhatsApp")}
      </a>
      <Link href="/account" onClick={onClose} className="mt-4 inline-block text-sm font-semibold text-gold-700">{t("profile")}</Link>
    </div>
  );
}
