"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { Property } from "@/lib/api";
import { PropertyCard } from "@/components/PropertyCard";
import { SectionHead } from "./SectionHead";
import "./LatestListings.css";

const chips = [["all", ""], ["apartment", "apartment"], ["villa", "villa"], ["riad", "riad"], ["house", "house"], ["land", "land"]] as const;

export function LatestListings({ items, total, locale }: { items: Property[]; total: number; locale: string }) {
  const t = useTranslations("Home");
  const tp = useTranslations("Properties");
  const [type, setType] = useState<(typeof chips)[number][1]>("");
  const listings = type ? items.filter((item) => item.type === type) : items;
  return (
    <section className="bg-ivory-50 pb-24 pt-[46px] lg:pb-[132px]">
      <div className="mx-auto max-w-[1214px] px-4 sm:px-6">
        <SectionHead eyebrow={t("latestEyebrow")} title={t("latestTitle")} />
        <div className="-mx-4 mt-10 flex gap-2.5 overflow-x-auto px-4 pb-1 md:justify-center">
          {chips.map(([key, value]) => (
            <button key={key} type="button" aria-pressed={type === value} onClick={() => setType(value)}
              className={`flex h-[46px] shrink-0 cursor-pointer items-center rounded-full border px-5 text-base font-medium motion-safe:transition-colors motion-safe:duration-200 ${type === value ? "border-navy-800 bg-navy-800 text-white" : "border-sand-300 text-navy-700"}`}>
              {key === "all" ? t("all") : tp(`typesPlural.${key}`)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <div key={type} className="latest-listings-results mt-8 grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}
            {!listings.length && <p className="col-span-full rounded-card border border-dashed border-sand-300 p-10 text-center text-stone-600">{tp("empty")}</p>}
          </div>
        </div>
        <p className="mt-11 text-center">
          <Link href="/properties" className="text-lg font-semibold text-navy-800">{t("viewAllN", { count: total })} ›</Link>
        </p>
      </div>
    </section>
  );
}
