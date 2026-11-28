import Image from "next/image";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api, tr } from "@/lib/api";
import { Breadcrumbs, Halo } from "@/components/MarketingDesign";
import { ReservedDialog } from "@/components/offplan/ReservedDialog";
import { ProjectExplorer } from "./ProjectExplorer";

export async function generateMetadata({ params }: PageProps<"/[locale]/off-plan/[slug]">) {
  const { slug } = await params;
  const project = await api.project(slug);
  return project ? { title: `${project.name} · Off-plan · Dari`, description: `New build in ${project.city.name.en}, delivery ${project.deliveryQuarter}.` } : {};
}

/** Figma 2.2 "Off-plan project". */
export default async function ProjectPage({ params }: PageProps<"/[locale]/off-plan/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [project, t, nav] = await Promise.all([api.project(slug), getTranslations("OffPlan"), getTranslations("Nav")]);
  if (!project) notFound();

  const city = tr(project.city.name, locale);
  const photos = project.photos.length ? project.photos : project.coverUrl ? [project.coverUrl] : [];
  const [cover, ...thumbs] = photos;
  const beds = project.stats.bedrooms;
  const types = beds ? (beds.min === beds.max ? t("bedShort", { n: beds.min }) : `${beds.min}–${beds.max} ${t("bed")}`) : "—";
  const lastUpdate = project.progressUpdates[0];
  const updated = lastUpdate ? new Intl.DateTimeFormat(locale === "ary" ? "ar-MA" : locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(lastUpdate.createdAt)) : null;

  // Construction stages are the plan steps between the deposit and the keys; progress decides which one is underway.
  const stages = project.paymentSteps.slice(1, -1);
  const current = stages.length ? Math.min(stages.length - 1, Math.floor((project.progressPct / 100) * stages.length)) : -1;

  const media = (
    <div>
      <ViewTransition name={`project-${project.slug}`} share="morph" default="none">
        <div className="relative h-[300px] overflow-hidden rounded-[20px] bg-navy-800 md:h-[460px]">
          {cover ? <Image src={cover} alt={project.name} fill priority sizes="(max-width: 1024px) 100vw, 760px" className="object-cover" /> : <div className="grid h-full place-items-center"><Halo /></div>}
          <div className="absolute inset-0 bg-navy-900/25" />
          <span className="absolute end-6 top-6 rounded-full bg-navy-800 px-5 py-2 text-xs font-semibold tracking-[1.44px] text-gold-300">{t("badge")}</span>
          {project.videoUrl && (
            <a href={project.videoUrl} target="_blank" rel="noreferrer" className="absolute inset-0 grid place-items-center" aria-label={t("watchDemo")}>
              <span className="flex flex-col items-center gap-3">
                <Image src="/icons/video-play.svg" alt="" width={148} height={148} className="-m-[30px]" />
                <span className="text-sm font-medium text-white">{t("watchDemo")}</span>
              </span>
            </a>
          )}
        </div>
      </ViewTransition>
      {thumbs.length > 0 && (
        <div className="mt-4 grid grid-cols-4 gap-2.5">
          {thumbs.slice(0, 4).map((src, i) => (
            <div key={`${i}-${src}`} className="relative h-[74px] overflow-hidden rounded-[12px] sm:h-[110px]">
              <Image src={src} alt="" fill sizes="180px" className="object-cover" />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const intro = (
    <div className="mt-12">
      <h1 className="font-display text-[clamp(34px,4vw,46px)] leading-tight text-navy-800">{project.name}</h1>
      <p className="mt-2 text-stone-600">
        {[city, project.district].filter(Boolean).join(" · ")}
        {project.developer.checkedAt && <> · <span className="font-medium text-gold-700">{t("developerChecked")}</span></>}
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          [t("delivery"), project.deliveryQuarter],
          [t("builtSoFar"), `${project.progressPct}%`],
          [t("units"), t("unitsLeft", { total: project.stats.unitsTotal, left: project.stats.unitsLeft })],
          [t("types"), types],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[14px] border border-sand-300 bg-white px-[18px] py-3.5">
            <dt className="text-xs text-stone-600">{k}</dt>
            <dd className="font-display mt-1 text-xl text-navy-800">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 max-w-[65ch] text-lg leading-relaxed text-stone-600">{tr(project.description, locale)}</p>
    </div>
  );

  return (
    <main className="mx-auto max-w-page px-4 pb-32 pt-6 sm:px-6 lg:pb-24">
      <div className="flex items-center gap-3">
        <Link href="/off-plan" transitionTypes={["nav-back"]} aria-label={t("back")} className="grid size-[34px] shrink-0 place-items-center rounded-full border border-sand-300 bg-white font-semibold text-navy-800 rtl:rotate-180">←</Link>
        <Breadcrumbs items={[{ label: nav("home"), href: "/" }, { label: nav("properties"), href: "/properties" }, { label: nav("offplan"), href: "/off-plan" }, { label: project.name }]} />
      </div>

      <div className="mt-6">
        <ProjectExplorer project={project} media={media} intro={intro} />
        <ReservedDialog />
      </div>

      {stages.length > 0 && (
        <section className="mt-20">
          <p className="text-xs font-semibold uppercase tracking-[1.68px] text-gold-700">{t("progressEyebrow")}</p>
          <h2 className="font-display mt-1 text-[32px] text-navy-800">
            {t("builtPct", { pct: project.progressPct })}{updated && ` · ${t("updated", { date: updated })}`}
          </h2>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-ivory-100" role="progressbar" aria-valuenow={project.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label={t("builtSoFar")}>
            <div className="h-full rounded-full bg-gold-500" style={{ width: `${project.progressPct}%` }} />
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {stages.map((stage, i) => {
              const photo = photos[(i + 1) % Math.max(photos.length, 1)];
              const state = i < current ? "done" : i === current ? "now" : "next";
              return (
                <article key={stage.id}>
                  <div className="relative h-[210px] overflow-hidden rounded-[16px] bg-navy-800">
                    {photo && <Image src={photo} alt="" fill sizes="(max-width: 768px) 100vw, 373px" className={`object-cover ${state === "next" ? "opacity-60 grayscale" : ""}`} />}
                  </div>
                  <h3 className="font-display mt-4 text-xl text-navy-800">{stage.label}</h3>
                  <p className={`mt-1 text-sm ${state === "done" ? "text-[#268c54]" : "text-stone-600"}`}>
                    {state === "done" ? `${t("done")} ✓` : state === "now" ? `${t("inProgress")}${lastUpdate?.note ? ` · ${lastUpdate.note}` : ""}` : t("starts", { date: stage.due })}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
