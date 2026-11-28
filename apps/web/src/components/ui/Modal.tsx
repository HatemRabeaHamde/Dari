"use client";
import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";

/**
 * The site's dialog (Figma 1.6 / 1.7 / 2.3 / 2.5): white card over a dimmed page. Built on <dialog>,
 * so focus trapping and Esc come from the browser. Closes on Esc, ✕ and a click on the backdrop;
 * the page behind stops scrolling while it is open.
 */
export function Modal({ open, onClose, labelledBy, children }: { open: boolean; onClose: () => void; labelledBy: string; children: ReactNode }) {
  const t = useTranslations("Booking");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    }
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => () => void (document.documentElement.style.overflow = ""), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      onClose={() => {
        document.documentElement.style.overflow = "";
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="m-auto max-h-[calc(100dvh-24px)] w-[min(480px,calc(100vw-24px))] overflow-y-auto rounded-[24px] bg-white p-0 text-navy-800 shadow-[0_20px_60px_rgba(0,0,0,0.3)] backdrop:bg-black/40"
    >
      <div className="relative px-6 pb-8 pt-7 sm:px-9">
        <button type="button" onClick={() => dialog.current?.close()} aria-label={t("close")} className="absolute end-4 top-4 grid size-10 place-items-center rounded-full text-lg text-stone-600 hover:bg-ivory-100">✕</button>
        {open && children}
      </div>
    </dialog>
  );
}

/** The small card naming what is being booked or reserved, with its photo (gold border, ivory background). */
export function SubjectCard({ photo, title, summary }: { photo: string | null; title: string; summary: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-gold-300 bg-ivory-50 p-3 text-start">
      <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-ivory-100">
        {photo && <Image src={photo} alt="" fill sizes="40px" className="object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{title}</p>
        <p className="text-[13px] text-stone-600">{summary}</p>
      </div>
    </div>
  );
}
