"use client";

import { createContext, useContext, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import "./AuthDialog.css";

const DismissContext = createContext<(() => void) | null>(null);

function isBackdrop(event: PointerEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export function AuthDialog({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const startedOutside = useRef(false);
  const [closing, setClosing] = useState(false);
  const router = useRouter();
  const t = useTranslations("EmailLogin");

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function dismiss() {
    if (closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.back();
      return;
    }
    setClosing(true);
  }

  return (
    <dialog ref={ref} aria-labelledby="auth-heading" data-closing={closing || undefined}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onPointerDown={(event) => { startedOutside.current = isBackdrop(event); }}
      onPointerUp={(event) => {
        if (startedOutside.current && isBackdrop(event)) dismiss();
        startedOutside.current = false;
      }}
      onPointerCancel={() => { startedOutside.current = false; }}
      onAnimationEnd={(event) => {
        if (closing && event.target === event.currentTarget && event.animationName === "auth-dialog-exit") router.back();
      }}
      className="auth-dialog fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(480px,calc(100vw-2rem))] max-w-none overflow-y-auto rounded-[26px] border-0 bg-white p-6 text-navy-800 shadow-2xl backdrop:bg-black/60 sm:p-9">
      <button type="button" onClick={dismiss} aria-label={t("close")}
        className="absolute end-3 top-3 grid size-10 place-items-center rounded-full text-2xl text-stone-600 transition-colors hover:bg-ivory-100 focus-visible:outline-2 focus-visible:outline-gold-700">×</button>
      <DismissContext.Provider value={dismiss}>{children}</DismissContext.Provider>
    </dialog>
  );
}

export function AuthDismiss({ children, className }: { children: ReactNode; className?: string }) {
  const dismiss = useContext(DismissContext);
  return <button type="button" className={className} onClick={dismiss ?? undefined}>{children}</button>;
}
