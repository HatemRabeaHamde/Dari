"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { getHeaderSession, type HeaderSession } from "@/app/[locale]/login/session-actions";

/** Fired after sign-in or a booking, so the header updates without a page load. */
export const SESSION_EVENT = "dari:session";
export const announceSession = () => window.dispatchEvent(new Event(SESSION_EVENT));

function useHeaderSession() {
  const pathname = usePathname();
  const [session, setSession] = useState<HeaderSession | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => getHeaderSession().then((s) => live && setSession(s)).catch(() => {});
    load();
    window.addEventListener(SESSION_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(SESSION_EVENT, load);
    };
  }, [pathname]);
  return session;
}

function LoginIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4 shrink-0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <circle cx="12" cy="7.25" r="3.25" />
    <path d="M5.5 20v-1.5a6.5 6.5 0 0 1 13 0V20" />
  </svg>;
}

/**
 * Figma 1.7 header: signed out, "Log in"; signed in, a bell (open viewings) and the client's initial and first name.
 * Until the session is known it shows "Log in", which is what most visitors see.
 */
export function HeaderAccount({ dark, compact, onNavigate }: { dark?: boolean; compact?: boolean; onNavigate?: () => void }) {
  const t = useTranslations("Nav");
  const session = useHeaderSession();
  const pill = `inline-flex h-11 items-center gap-[7px] whitespace-nowrap rounded-full border text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 ${
    dark ? "border-white/60 bg-white/10 text-white hover:bg-white/20" : "border-sand-300 text-navy-700 hover:bg-ivory-100"
  }`;
  const client = session?.client;

  if (!client) {
    return <Link href="/login" onClick={onNavigate} className={`${pill} px-3`}><LoginIcon />{t("login")}</Link>;
  }
  const name = client.name?.trim().split(/\s+/)[0] || client.email?.split("@")[0] || "";
  const count = session.openViewings;
  return (
    <div className="flex items-center gap-2">
      {!compact && (
        <Link href="/account" onClick={onNavigate} aria-label={t("viewings", { count })} className={`${pill} relative w-11 justify-center`}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-[18px]" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9a6 6 0 1 1 12 0c0 4.5 1.5 6 2 7H4c.5-1 2-2.5 2-7Z" /><path d="M10 19.5a2 2 0 0 0 4 0" />
          </svg>
          {count > 0 && <span className="absolute -end-0.5 -top-0.5 grid size-[18px] place-items-center rounded-full bg-gold-500 text-[10px] font-bold text-navy-800">{count}</span>}
        </Link>
      )}
      <Link href="/account" onClick={onNavigate} className={`${pill} pe-4 ps-1.5`}>
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-gold-300 text-sm font-semibold uppercase text-navy-800">{name.charAt(0)}</span>
        <span className="max-w-[9rem] truncate">{name}</span>
      </Link>
    </div>
  );
}
