import Image from "next/image";
import { ViewTransition } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api, tr } from "@/lib/api";
import { Breadcrumbs, Halo } from "@/components/MarketingDesign";
import { Money } from "@/components/Money";
import { PropertyTabs } from "@/components/PropertyTabs";
import { OffPlanSort } from "@/components/offplan/OffPlanSort";
import { OFFPLAN_SORTS } from "@/components/offplan/sorts";

export const metadata = { title: "New builds in Morocco · Off-plan · Dari" };

/** Figma 2.1 "Properties · Off-plan": same frame as the ready-to-move-in list (1.4), with project cards. */
export default async function OffPlanPage({ params, searchParams }: PageProps<"/[locale]/off-plan">) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const sort = OFFPLAN_SORTS.find((value) => value === query.sort) ?? "delivery";
  const city = typeof query.city === "string" ? query.city : "";
  const filters = new URLSearchParams({ sort });
  if (city) filters.set("city", city);
  const [projects, t, nav] = await Promise.all([api.projects(filters), getTranslations("OffPlanList"), getTranslations("Nav")]);

  const trust = (["checked", "demo", "plan", "online"] as const).map((key) => ({ key, title: t(`trust.${key}`), body: t(`trust.${key}Body`) }));

  return (
    <main className="mx-auto max-w-page px-4 pb-24 pt-6 sm:px-6">
      <div className="flex items-center gap-3">
        <Link href="/properties" transitionTypes={["nav-back"]} aria-label={nav("properties")} className="grid size-[34px] shrink-0 place-items-center rounded-full border border-sand-300 bg-white font-semibold text-navy-800 rtl:rotate-180">←</Link>
        <Breadcrumbs items={[{ label: nav("home"), href: "/" }, { label: nav("properties"), href: "/properties" }, { label: t("crumb") }]} />
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="font-display text-[clamp(36px,4.2vw,56px)] leading-[1.05] tracking-[-0.02em] text-navy-800">{t("title")}</h1>
          <p className="mt-3 max-w-[620px] text-[17px] text-stone-600">{t("intro")}</p>
        </div>
        <PropertyTabs offplan />
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {trust.map(({ key, title, body }) => (
          <li key={key} className="rounded-[18px] border border-sand-300 bg-white px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="font-display text-[15px] leading-snug text-navy-800 sm:text-[17px]">{title}</p>
            <p className="mt-0.5 text-[13px] text-stone-600">{body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-[26px] text-navy-800">{t("count", { count: projects?.length ?? 0 })}</h2>
        <OffPlanSort sort={sort} city={city} />
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects?.map((project) => {
          const beds = project.stats.bedrooms;
          const range = beds ? (beds.min === beds.max ? `${beds.min}` : `${beds.min}–${beds.max}`) : null;
          return (
            <Link key={project.id} href={`/off-plan/${project.slug}`} prefetch transitionTypes={["nav-forward"]}
              className="group flex flex-col overflow-hidden rounded-[24px] border border-sand-300 bg-white transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(6,34,68,0.12)]">
              <div className="relative h-[240px] bg-navy-800">
                <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
                  <div className="absolute inset-0 overflow-hidden">
                    {project.coverUrl ? <Image src={project.coverUrl} alt="" fill sizes="(max-width: 640px) 100vw, 380px" className="object-cover transition duration-500 ease-out group-hover:scale-[1.04]" /> : <div className="grid h-full place-items-center"><Halo /></div>}
                  </div>
                </ViewTransition>
                <span className="absolute start-4 top-4 rounded-full bg-navy-800 px-3.5 py-1.5 text-[11px] font-semibold tracking-[1.2px] text-white">{t("badge")}</span>
                {project.videoUrl && (
                  <span className="absolute end-4 top-4 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-navy-800">
                    <span aria-hidden="true" className="grid size-4 place-items-center rounded-[3px] bg-navy-800 text-[7px] text-white">▶</span>{t("demo")}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-[22px] text-navy-800">{project.name}</h3>
                <p className="mt-0.5 text-sm text-stone-600">{[tr(project.city.name, locale), project.district].filter(Boolean).join(" · ")}</p>

                <div className="mt-4 flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-navy-800">{t("delivery", { quarter: project.deliveryQuarter })}</span>
                  <span className="font-semibold text-gold-700">{t("built", { pct: project.progressPct })}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ivory-100" role="progressbar" aria-valuenow={project.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label={t("built", { pct: project.progressPct })}>
                  <div className="h-full rounded-full bg-gold-500" style={{ width: `${project.progressPct}%` }} />
                </div>
                <p className="mt-3 border-b border-ivory-100 pb-4 text-[13px] text-stone-600">
                  {[range && t("bedHomes", { range }), t("units", { n: project.stats.unitsTotal }), t("left", { n: project.stats.unitsLeft })].filter(Boolean).join(" · ")}
                </p>

                <p className="font-display mt-4 text-[22px] text-navy-800">
                  {project.stats.fromPriceEur === null ? t("askAvailability") : <>{t("fromLabel")} <Money eur={project.stats.fromPriceEur} /></>}
                </p>
                <p className="text-[13px] text-stone-600">{t("depositToReserve", { pct: project.depositPct })}</p>
                <span className="mt-5 flex h-11 items-center justify-center gap-1.5 rounded-full border border-navy-800 text-sm font-semibold text-navy-800 transition-colors group-hover:bg-navy-800 group-hover:text-white">
                  {t("view")} <span aria-hidden="true" className="rtl:rotate-180">→</span>
                </span>
              </div>
            </Link>
          );
        })}
        {!projects?.length && <p className="col-span-full rounded-[20px] border border-dashed border-sand-300 p-8 text-center text-stone-600">{t("empty")}</p>}
      </div>
    </main>
  );
}
