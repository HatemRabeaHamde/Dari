import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { PropertyTypeSummary } from "@/lib/api";
import { SectionHead } from "./SectionHead";
import "./BrowseByType.css";

const tiles = [
  { type: "riad", size: "tall", fallback: "/photos/riad-mouassine.jpg" },
  { type: "villa", size: "wide", fallback: "/photos/villa-palmeraie.jpg" },
  { type: "apartment", size: "small", fallback: "/photos/apartment-anfa.jpg" },
  { type: "house", size: "small", fallback: "/photos/house-marshan.jpg" },
  { type: "land", size: "small", fallback: null },
] as const;

export async function BrowseByType({ summary }: { summary: PropertyTypeSummary | null }) {
  const [t, tp] = await Promise.all([getTranslations("Home"), getTranslations("Properties")]);

  return (
    <section className="bg-ivory-50 py-20 lg:py-[76px]">
      <div className="mx-auto max-w-[1214px] px-4 sm:px-6">
        <SectionHead mark={false} eyebrow={t("typeEyebrow")} title={t("typeTitle")} sub={t("typeSub")} />
        <div className="browse-type-grid mt-10 grid grid-cols-2 gap-3 sm:grid-cols-6 sm:gap-[14px] lg:mt-14 lg:grid-cols-12 lg:grid-rows-2">
          {tiles.map(({ type, size, fallback }) => {
            const photo = summary?.[type]?.photo ?? fallback;
            const count = summary?.[type]?.count ?? 0;
            const large = size !== "small";
            const layout = size === "tall"
              ? "col-span-2 min-h-[320px] sm:col-span-3 lg:col-span-6 lg:row-span-2"
              : size === "wide"
                ? "col-span-2 min-h-[265px] sm:col-span-3 lg:col-span-6"
                : "last:col-span-2 min-h-[200px] sm:col-span-2 sm:last:col-span-2 lg:min-h-[255px]";
            return (
              <Link key={type} href={{ pathname: "/properties", query: { type } }}
                className={`browse-type-tile relative isolate flex min-w-0 items-end overflow-hidden rounded-3xl bg-navy-800 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-700 ${layout}`}>
                <Image src={photo ?? "/icons/zellige.svg"} alt="" fill loading="lazy"
                  sizes={large ? "(max-width: 639px) 100vw, (max-width: 1214px) 50vw, 576px" : "(max-width: 639px) 50vw, (max-width: 1023px) 34vw, 190px"}
                  className="browse-type-photo object-cover" />
                {photo && <div className="browse-type-shade pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent from-20% to-navy-900/95" />}
                <div className={`browse-type-copy relative min-w-0 ${large ? "p-5 pe-20 sm:p-7 sm:pe-24" : "p-4"}`}>
                  <h3 className={`font-display break-words leading-tight ${size === "tall" ? "text-4xl lg:text-[56px]" : size === "wide" ? "text-3xl lg:text-[40px]" : "text-[clamp(18px,2vw,24px)]"}`}>
                    {tp(`typesPlural.${type}`)}
                  </h3>
                  {summary && <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-gold-300">
                    {count} {t(type === "land" ? "plots" : "homesWord")}
                  </p>}
                  {type === "riad" || type === "villa" ? <p className="mt-2 max-w-md text-sm leading-snug text-white/85 sm:text-[15px]">{t(`typeDesc.${type}`)}</p> : null}
                </div>
                <span aria-hidden="true" className={`browse-type-arrow absolute grid place-items-center rounded-full border border-white/45 bg-navy-900/35 text-white backdrop-blur-sm ${large ? "bottom-5 end-5 size-11 sm:bottom-7 sm:end-7" : "end-3.5 top-3.5 size-9"}`}>
                  <span className="rtl:rotate-180">→</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
