"use client";

import Image from "next/image";
import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { CURRENCIES, setCurrency, useCurrency } from "@/lib/currency";

const labels: Record<string, string> = { en: "EN", fr: "FR", nl: "NL", de: "DE", ar: "AR", ary: "دارجة" };

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const currency = useCurrency();
  const t = useTranslations("Nav");

  return (
    <details ref={menu} className="relative" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    }}>
      <summary aria-label={locale === "fr" ? "Langue et devise" : "Language and currency"}
        className={`flex h-11 cursor-pointer list-none items-center gap-[7px] whitespace-nowrap rounded-full border px-3 text-sm font-medium [&::-webkit-details-marker]:hidden ${dark ? "border-white/60 bg-white/10 text-white" : "border-sand-300 text-navy-700"}`}>
        <Image src="/icons/globe.svg" alt="" width={16} height={16} className={dark ? "" : "invert"} />
        <span>{labels[locale]} · {currency}</span>
        <span aria-hidden="true">⌄</span>
      </summary>
      <div className="absolute start-0 top-[calc(100%+8px)] z-50 w-[min(320px,80vw)] rounded-[22px] border border-white/70 bg-ivory-50 p-[18px] text-navy-800 shadow-lg sm:start-auto sm:end-0">
        <p className="text-sm font-semibold">{locale === "fr" ? "Langue" : "Language"}</p>
        <div className="mt-2 grid grid-cols-6 gap-1 rounded-full bg-ivory-100 p-1">
          {routing.locales.map((nextLocale) => (
            <button key={nextLocale} type="button" aria-pressed={locale === nextLocale}
              onClick={() => {
                if (menu.current) menu.current.open = false;
                router.replace(pathname + window.location.search + window.location.hash, { locale: nextLocale });
              }}
              className={`h-9 rounded-full text-sm ${locale === nextLocale ? "bg-white font-semibold shadow-sm" : "text-stone-600 hover:bg-white/70"}`}>
              {labels[nextLocale]}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm font-semibold">{locale === "fr" ? "Devise" : "Currency"}</p>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-full bg-ivory-100 p-1">
          {CURRENCIES.map((c) => (
            <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)}
              className={`h-9 rounded-full text-sm ${currency === c ? "bg-white font-semibold shadow-sm" : "text-stone-600 hover:bg-white/70"}`}>
              {c}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-stone-600">{t("currencyNote")}</p>
      </div>
    </details>
  );
}
