import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api, eur } from "@/lib/api";
import { Breadcrumbs, waLink, WhatsAppGlyph } from "@/components/MarketingDesign";
import { getClientProfile } from "../../../login/profile";
import { ReserveForm } from "./ReserveForm";

export const metadata = { title: "Reserve your unit · Dari", robots: { index: false } };

function ordinal(n: number, locale: string) {
  if (!locale.startsWith("en")) return String(n);
  const s = ({ one: "st", two: "nd", few: "rd" } as Partial<Record<Intl.LDMLPluralRule, string>>)[new Intl.PluralRules("en", { type: "ordinal" }).select(n)] ?? "th";
  return `${n}${s}`;
}

/** Figma 2.4 "Confirm reservation": the signed-in client checks the unit and the deposit, then confirms. */
export default async function ReservePage({ params, searchParams }: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const code = (await searchParams).unit;
  const [project, client, t, nav, o] = await Promise.all([
    api.project(slug), getClientProfile(), getTranslations("Reserve"), getTranslations("Nav"), getTranslations("OffPlan"),
  ]);
  if (!project) notFound();
  const unit = typeof code === "string" ? project.units.find((u) => u.code === code) : undefined;
  if (!unit) notFound();
  // Reserving needs an account: back to the project, where "Reserve" asks to log in first.
  if (!client) redirect(`/${locale}/off-plan/${slug}?unit=${encodeURIComponent(unit.code)}`);

  const deposit = Math.round((unit.priceEur * project.depositPct) / 100);
  const later = Math.max(0, project.paymentSteps.length - 1);
  const photo = project.photos[0] ?? project.coverUrl;
  const row = "flex justify-between gap-4 py-2.5 text-sm";

  return (
    <main className="mx-auto max-w-page px-4 pb-24 pt-6 sm:px-6">
      <div className="flex items-center gap-3">
        <Link href={`/off-plan/${slug}?unit=${unit.code}`} aria-label={o("back")} className="grid size-[34px] shrink-0 place-items-center rounded-full border border-sand-300 bg-white font-semibold text-navy-800 rtl:rotate-180">←</Link>
        <Breadcrumbs items={[
          { label: nav("home"), href: "/" }, { label: nav("properties"), href: "/properties" }, { label: nav("offplan"), href: "/off-plan" },
          { label: project.name, href: `/off-plan/${slug}` }, { label: t("crumb") },
        ]} />
      </div>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(32px,4vw,44px)] leading-tight text-navy-800">{t("title")}</h1>
          <p className="mt-2 text-stone-600">{t("subtitle", { code: unit.code, project: project.name })}</p>
          {unit.status === "available" ? (
            <ReserveForm projectSlug={slug} unitCode={unit.code} clientName={client.name ?? client.email ?? ""} advisor={t("yourAdvisor")} />
          ) : (
            <div className="mt-8 rounded-[20px] bg-ivory-100 p-6">
              <p className="font-semibold text-navy-800">{t("error.taken")}</p>
              <Link href={`/off-plan/${slug}#units`} className="mt-4 inline-block rounded-full bg-navy-800 px-5 py-3 text-sm font-semibold text-white">{t("chooseAnother")}</Link>
            </div>
          )}
        </div>

        <aside className="overflow-hidden rounded-[20px] border border-sand-300 bg-white lg:sticky lg:top-[104px]">
          <div className="relative h-[200px] bg-ivory-100">
            {photo && <Image src={photo} alt="" fill sizes="400px" className="object-cover" />}
          </div>
          <div className="p-6">
            <h2 className="font-display text-[24px] text-navy-800">{project.name}</h2>
            <p className="mt-1 text-sm text-stone-600">
              {[t("unit", { code: unit.code }), o("bedShort", { n: unit.bedrooms }), `${unit.sizeM2} m²`, t("floor", { n: ordinal(unit.floor, locale) })].join(" · ")}
            </p>
            <dl className="mt-4 divide-y divide-ivory-100 border-y border-ivory-100">
              <div className={row}><dt className="text-stone-600">{t("price")}</dt><dd className="font-semibold text-navy-800">{eur(unit.priceEur)}</dd></div>
              <div className={row}><dt className="text-stone-600">{t("deposit", { pct: project.depositPct })}</dt><dd className="font-semibold text-navy-800">{eur(deposit)}</dd></div>
              <div className={row}><dt className="text-stone-600">{t("thenByStage")}</dt><dd className="font-semibold text-navy-800">{t("payments", { n: later })}</dd></div>
              <div className={row}><dt className="text-stone-600">{o("keys")}</dt><dd className="font-semibold text-navy-800">{project.deliveryQuarter}</dd></div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-stone-600">{t("refundNote")}</p>
            <a href={waLink(`Hello Dari, I have a question about unit ${unit.code} at ${project.name}.`)} target="_blank" rel="noreferrer"
              className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-semibold text-white transition-colors hover:bg-whatsapp-hover">
              <WhatsAppGlyph size={18} /> {t("askAdvisor")}
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
}
