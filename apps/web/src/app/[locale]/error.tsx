"use client";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { waLink, WhatsAppGlyph } from "@/components/MarketingDesign";

/** When a page cannot load its data (API down, timeout): keep the header and footer, offer a retry and a person. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("PageError");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">{t("eyebrow")}</p>
      <h1 className="font-display mt-3 text-[clamp(32px,5vw,52px)] leading-tight text-navy-800">{t("title")}</h1>
      <p className="mt-4 text-lg text-stone-600">{t("body")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="flex h-12 items-center rounded-full bg-navy-800 px-6 font-semibold text-white">{t("retry")}</button>
        <a href={waLink("Hello Dari, a page on your website did not load.")} target="_blank" rel="noreferrer" className="flex h-12 items-center gap-2 rounded-full bg-whatsapp px-6 font-semibold text-white"><WhatsAppGlyph size={18} /> {t("whatsapp")}</a>
        <Link href="/" className="flex h-12 items-center rounded-full border border-sand-300 px-6 font-semibold text-navy-800">{t("home")}</Link>
      </div>
    </main>
  );
}
