"use client";
import { siteDomain } from "@/lib/site";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { waLink, WhatsAppGlyph } from "./MarketingDesign";

/**
 * The round WhatsApp button from the Figma design ("WhatsApp · floating"). Appears once the
 * visitor scrolls past the first screen, so it never covers the hero, and pre-fills which
 * page they were on. Desktop only: on phones the header already carries WhatsApp.
 */
export function FloatingWhatsApp() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname.startsWith("/admin")) return null;
  return (
    <a
      href={waLink(`Hello Dari, I'm looking at ${pathname === "/" ? "your website" : `${siteDomain}${pathname}`}.`)}
      target="_blank"
      rel="noreferrer"
      aria-label={t("whatsapp")}
      className={`fixed bottom-6 end-6 z-40 hidden size-16 place-items-center rounded-full bg-whatsapp text-white shadow-[0_12px_30px_rgba(6,34,68,0.28)] transition duration-300 ease-out hover:scale-105 lg:grid ${shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
    >
      <WhatsAppGlyph size={28} />
    </a>
  );
}
