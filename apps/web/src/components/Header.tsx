"use client";

import Image from "next/image";
import { useSelectedLayoutSegments } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { HeaderAccount } from "./HeaderAccount";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { waLink, WhatsAppGlyph } from "./MarketingDesign";

const nav = [
  { href: "/", label: "home" },
  { href: "/properties", label: "properties" },
  { href: "/about", label: "about" },
] as const;

export function Header() {
  const t = useTranslations("Nav");
  const doors = useTranslations("Home.doors");
  const urlPath = usePathname();
  const segments = useSelectedLayoutSegments();
  const pathname = urlPath === "/login" ? `/${segments.join("/")}` : urlPath;
  const [menu, setMenu] = useState<"services" | "mobile" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const overHero = ["/", "/services", "/sell", "/partners/apply"].includes(pathname);
  // Over a dark hero the header starts as glass; once the page scrolls it turns solid, so it stays readable everywhere.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const dark = overHero && !scrolled;
  const services = [
    { href: "/properties", key: "buy" },
    { href: "/sell", key: "sell" },
    { href: "/services", key: "build" },
  ] as const;

  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenu(null);
  }

  useEffect(() => {
    function closeOnOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMenu(null);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu(null);
    }
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  function toggle(next: typeof menu) {
    setMenu((previous) => previous === next ? null : next);
  }

  const pill = `flex h-11 items-center justify-center rounded-full border text-sm font-medium ${dark ? "border-white/60 bg-white/10" : "border-sand-300 bg-white/40"}`;
  const active = (href: string) => href === "/" ? pathname === "/" : pathname.startsWith(href) || (href === "/properties" && pathname.startsWith("/off-plan"));
  const linkClass = (href: string) => `text-sm font-medium ${active(href) ? (dark ? "text-gold-300" : "text-gold-700") : ""}`;

  return (
    <header style={{ viewTransitionName: "site-header" }} className={`${overHero ? "fixed" : "sticky"} inset-x-0 top-0 z-40 px-3 pt-2.5 sm:px-6`}>
      <div ref={root} className="relative mx-auto max-w-[1206px]">
        <div className={`flex h-[70px] items-center justify-between rounded-full border pe-3 ps-4 backdrop-blur-xl transition-[background-color,border-color,color,box-shadow] duration-300 ease-out sm:ps-5 ${dark ? "border-white/60 bg-white/10 text-white" : "border-white/70 bg-white/90 text-navy-800 shadow-[0_10px_30px_rgba(6,34,68,0.10)]"}`}>
          <Link href="/" aria-label="Dari" onClick={() => setMenu(null)}>
            <Image src={dark ? "/home/logo-light.png" : "/icons/logo-navy.png"} alt="" width={101} height={62} className="h-[52px] w-[82px] object-contain sm:h-[62px] sm:w-[101px]" priority />
          </Link>
          <nav aria-label={t("menu")} className="hidden items-center gap-9 lg:flex">
            <Link href="/" aria-current={active("/") ? "page" : undefined} className={linkClass("/")} onClick={() => setMenu(null)}>{t("home")}</Link>
            <div className="relative">
              <button type="button" aria-expanded={menu === "services"} onClick={() => toggle("services")} className={`flex items-center gap-2 ${linkClass("/services")}`}>
                {t("services")} <span aria-hidden="true">⌄</span>
              </button>
              {menu === "services" && (
                <ul className="absolute start-0 top-10 w-[300px] rounded-[22px] border border-white/70 bg-white/95 p-2 text-navy-800 shadow-lg backdrop-blur-xl">
                  {services.map(({ href, key }) => <li key={href}>
                    <Link href={href} onClick={() => setMenu(null)} className="block rounded-2xl px-4 py-3 hover:bg-ivory-100">
                      <span className="block font-semibold">{doors(`${key}.title`)}</span>
                      <span className="block text-xs text-stone-600">{doors(`${key}.tag`)}</span>
                    </Link>
                  </li>)}
                </ul>
              )}
            </div>
            {nav.slice(1).map(({ href, label }) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={linkClass(href)} onClick={() => setMenu(null)}>{t(label)}</Link>)}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block"><LanguageSwitcher dark={dark} /></div>
            <div className="hidden lg:block"><HeaderAccount dark={dark} onNavigate={() => setMenu(null)} /></div>
            <Link href="/contact" onClick={() => setMenu(null)} className={`hidden h-11 items-center rounded-full px-6 text-sm font-semibold sm:flex ${dark ? "bg-white text-navy-800" : "bg-navy-800 text-white"}`}>{t("contact")}</Link>
            <a href={waLink()} aria-label="WhatsApp" className="grid size-11 place-items-center rounded-full bg-whatsapp text-white lg:hidden"><WhatsAppGlyph /></a>
            <button type="button" aria-label={t("menu")} aria-expanded={menu === "mobile"} onClick={() => toggle("mobile")} className={`${pill} w-11 lg:hidden`}>
              <span aria-hidden="true" className="text-lg">{menu === "mobile" ? "×" : "☰"}</span>
            </button>
          </div>
        </div>
        {menu === "mobile" && (
          <nav aria-label={t("menu")} className="absolute inset-x-0 top-[78px] max-h-[75dvh] overflow-y-auto rounded-[22px] bg-white p-3 text-navy-800 shadow-lg lg:hidden">
            {nav.map(({ href, label }) => <Link key={href} href={href} onClick={() => setMenu(null)} className="block rounded-xl px-4 py-3 hover:bg-ivory-100">{t(label)}</Link>)}
            {services.slice(1).map(({ href, key }) => <Link key={href} href={href} onClick={() => setMenu(null)} className="block rounded-xl px-4 py-3 hover:bg-ivory-100">{doors(`${key}.title`)}</Link>)}
            <Link href="/off-plan" onClick={() => setMenu(null)} className="block rounded-xl px-4 py-3 hover:bg-ivory-100">{t("offplan")}</Link>
            <Link href="/partners/apply" onClick={() => setMenu(null)} className="block rounded-xl px-4 py-3 hover:bg-ivory-100">{t("partner")}</Link>
            <div className="flex flex-wrap items-center gap-2 p-2 sm:hidden">
              <LanguageSwitcher />
              <HeaderAccount compact onNavigate={() => setMenu(null)} />
              <Link href="/contact" onClick={() => setMenu(null)} className="flex h-11 items-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white">{t("contact")}</Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
