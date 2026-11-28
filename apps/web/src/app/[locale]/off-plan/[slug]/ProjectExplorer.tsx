"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { eur, type ProjectDetail } from "@/lib/api";
import { MAD_PER_EUR } from "@/lib/estimate";
import { waLink, WhatsAppGlyph } from "@/components/MarketingDesign";
import { Money } from "@/components/Money";
import { ReserveButton } from "@/components/offplan/ReserveButton";

type Unit = ProjectDetail["units"][number];
const PAGE = 8;
const statusStyle: Record<string, string> = {
  available: "bg-[#e0f2e5] text-[#268c54]",
  reserved: "bg-ivory-100 text-stone-600",
  sold: "bg-ivory-100 text-stone-600",
};

function ordinal(n: number, locale: string) {
  if (!locale.startsWith("en")) return String(n);
  const suffix: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };
  const s = suffix[new Intl.PluralRules("en", { type: "ordinal" }).select(n)] ?? "th";
  return `${n}${s}`;
}

/**
 * Figma 2.2: one selected unit drives the price box, the unit table and the payment-plan amounts.
 * The selection lives in the URL (?unit=B-204) so a shared link opens on the same unit.
 */
export function ProjectExplorer({ project, media, intro }: { project: ProjectDetail; media: ReactNode; intro: ReactNode }) {
  const t = useTranslations("OffPlan");
  const locale = useLocale();
  const available = useMemo(() => project.units.filter((u) => u.status === "available").sort((a, b) => a.priceEur - b.priceEur), [project.units]);
  const ordered = useMemo(
    () => [...available, ...project.units.filter((u) => u.status !== "available").sort((a, b) => a.code.localeCompare(b.code))],
    [available, project.units],
  );
  const bedrooms = [...new Set(project.units.map((u) => u.bedrooms))].sort((a, b) => a - b);

  const [selectedCode, setSelectedCode] = useState<string | undefined>(available[0]?.code);
  // Read ?unit= after hydration, so the server HTML and the first client render match.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("unit");
    if (fromUrl && available.some((u) => u.code === fromUrl)) setSelectedCode(fromUrl);
  }, [available]);
  const [beds, setBeds] = useState<number | "all">("all");
  const [showAll, setShowAll] = useState(false);
  const selected: Unit | undefined = project.units.find((u) => u.code === selectedCode);

  function select(unit: Unit) {
    setSelectedCode(unit.code);
    const url = new URL(window.location.href);
    url.searchParams.set("unit", unit.code);
    window.history.replaceState(null, "", url);
  }

  const filtered = ordered.filter((u) => beds === "all" || u.bedrooms === beds);
  const visible = showAll ? filtered : filtered.slice(0, PAGE);
  const price = selected?.priceEur ?? project.stats.fromPriceEur ?? 0;
  const madM = ((price * MAD_PER_EUR) / 1_000_000).toFixed(2);
  const askHref = `/contact?project=${project.slug}`;
  const reservable = selected && selected.status === "available"
    ? { projectSlug: project.slug, projectName: project.name, photo: project.photos[0] ?? project.coverUrl, code: selected.code,
        summary: [t("bedShort", { n: selected.bedrooms }), `${selected.sizeM2} m²`, eur(selected.priceEur)].map((p) => `\u2068${p}\u2069`).join(" · ") }
    : null;
  const label = "text-xs font-semibold uppercase tracking-[1.68px] text-gold-700";
  const steps = project.paymentSteps;

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[1fr_366px]">
        <div className="min-w-0">
          {media}
          {intro}
        </div>

        {/* Price box: follows the selected unit and stays in view on desktop. */}
        <aside className="lg:sticky lg:top-[104px] lg:self-start">
          <div className="rounded-[20px] border border-sand-300 bg-white p-7 shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
            <p className={label}>{selected ? t("unitPrice", { code: selected.code }) : t("from")}</p>
            <p className="font-display mt-1 text-[38px] text-navy-800"><Money eur={price} /></p>
            <p className="text-sm text-stone-600">
              ≈ {madM}M MAD{selected ? ` · ${t("bedShort", { n: selected.bedrooms })}, ${selected.sizeM2} m²` : ""}
            </p>
            <dl className="mt-5 space-y-3 border-t border-ivory-100 pt-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-stone-600">{t("reserveWith")}</dt><dd className="font-semibold">{t("deposit", { pct: project.depositPct })}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-stone-600">{t("thenPay")}</dt><dd className="font-semibold">{t("byStage")}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-stone-600">{t("keys")}</dt><dd className="font-semibold">{project.deliveryQuarter}</dd></div>
            </dl>
            {reservable ? (
              <ReserveButton unit={reservable} className="mt-6 flex h-[52px] w-full items-center justify-center rounded-full bg-navy-800 font-semibold text-white transition-colors hover:bg-navy-900 disabled:opacity-70">
                {t("reserveUnit", { code: reservable.code })}
              </ReserveButton>
            ) : (
              <Link href={askHref} className="mt-6 flex h-[52px] items-center justify-center rounded-full bg-navy-800 font-semibold text-white">{t("askAvailability")}</Link>
            )}
            <a href={waLink(`Hello Dari, I'm interested in ${project.name}${selected ? `, unit ${selected.code}` : ""}.`)} target="_blank" rel="noreferrer"
              className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-whatsapp font-semibold text-white transition-colors hover:bg-whatsapp-hover"><WhatsAppGlyph /> {t("talkWhatsApp")}</a>
            <p className="mt-4 text-center text-xs text-stone-600">🔒 {t("reserveNote")}</p>
          </div>
        </aside>
      </div>

      {/* Phones: the price box sits below the photos, so the selected unit and its action stay pinned. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-sand-300 bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1 ps-1">
          <p className="truncate text-xs text-stone-600">{selected ? t("unitPrice", { code: selected.code }) : t("from")}</p>
          <p className="font-display text-lg leading-tight text-navy-800"><Money eur={price} /></p>
        </div>
        {reservable ? (
          <ReserveButton unit={reservable} className="flex h-12 items-center rounded-full bg-navy-800 px-5 text-sm font-semibold text-white disabled:opacity-70">{t("reserveShort")}</ReserveButton>
        ) : (
          <Link href={askHref} className="flex h-12 items-center rounded-full bg-navy-800 px-5 text-sm font-semibold text-white">{t("askAvailability")}</Link>
        )}
        <a href={waLink(`Hello Dari, I'm interested in ${project.name}${selected ? `, unit ${selected.code}` : ""}.`)} target="_blank" rel="noreferrer" aria-label={t("talkWhatsApp")} className="grid size-12 shrink-0 place-items-center rounded-full bg-whatsapp text-white"><WhatsAppGlyph /></a>
      </div>

      <section className="mt-20" id="units">
        <p className={label}>{t("availableUnits")}</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[32px] text-navy-800">{t("chooseUnit")}</h2>
          {bedrooms.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("filterBeds")}>
              {(["all", ...bedrooms] as const).map((b) => (
                <button key={b} type="button" onClick={() => { setBeds(b); setShowAll(false); }} aria-pressed={beds === b}
                  className={`h-10 rounded-full px-4 text-sm font-semibold transition ${beds === b ? "bg-navy-800 text-white" : "border border-sand-300 text-navy-800 hover:bg-white"}`}>
                  {b === "all" ? t("all") : t("bedShort", { n: b })}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Phones: one card per unit; the table needs more width than a phone has. */}
        <ul className="mt-6 space-y-2 md:hidden">
          {visible.map((u) => {
            const isSelected = u.code === selectedCode;
            return (
              <li key={u.id} className={`flex items-center gap-3 rounded-[14px] border bg-white p-4 ${isSelected ? "border-navy-800" : "border-sand-300"} ${u.status === "available" ? "" : "opacity-70"}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy-800">{u.code} <span className="font-normal text-stone-600">· {t("bedShort", { n: u.bedrooms })} · {u.sizeM2} m²</span></p>
                  <p className="mt-0.5 text-sm text-stone-600">{t("col.floor")} {ordinal(u.floor, locale)}{u.view ? ` · ${u.view}` : ""}</p>
                  <p className="mt-1 font-semibold text-navy-800"><Money eur={u.priceEur} /></p>
                </div>
                {u.status === "available" ? (
                  <button type="button" onClick={() => select(u)} aria-pressed={isSelected}
                    className={`h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold ${isSelected ? "bg-navy-800 text-white" : "border border-navy-800 text-navy-800"}`}>
                    {isSelected ? `✓ ${t("selected")}` : t("select")}
                  </button>
                ) : (
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[u.status] ?? ""}`}>{t(`status.${u.status}`)}</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] border-separate border-spacing-y-2 whitespace-nowrap text-[15px]">
            <thead>
              <tr className="text-start text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">
                {[t("col.unit"), t("col.type"), t("col.size"), t("col.floor"), t("col.view"), t("col.price"), t("col.status")].map((h, i) => (
                  <th key={h} scope="col" className={`bg-ivory-100 px-6 py-4 text-start font-semibold ${i === 0 ? "rounded-s-[12px]" : ""}`}>{h}</th>
                ))}
                <th className="rounded-e-[12px] bg-ivory-100 px-6 py-4"><span className="sr-only">{t("col.select")}</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => {
                const isSelected = u.code === selectedCode;
                const cell = `border-y px-6 py-3.5 transition-colors ${isSelected ? "border-navy-800 bg-white" : "border-sand-300 bg-white"}`;
                return (
                  <tr key={u.id} className={u.status === "available" ? "" : "opacity-70"}>
                    <td className={`${cell} rounded-s-[12px] border-s font-semibold`}>{u.code}</td>
                    <td className={cell}>{t("bedShort", { n: u.bedrooms })}</td>
                    <td className={cell}>{u.sizeM2} m²</td>
                    <td className={cell}>{ordinal(u.floor, locale)}</td>
                    <td className={cell}>{u.view ?? "—"}</td>
                    <td className={`${cell} font-semibold`}><Money eur={u.priceEur} /></td>
                    <td className={cell}><span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[u.status] ?? ""}`}>{t(`status.${u.status}`)}</span></td>
                    <td className={`${cell} rounded-e-[12px] border-e text-end`}>
                      {u.status === "available" && (
                        <button type="button" onClick={() => select(u)} aria-pressed={isSelected}
                          className={`h-9 w-[140px] rounded-full text-[13px] font-semibold transition ${isSelected ? "bg-navy-800 text-white" : "border border-navy-800 text-navy-800 hover:bg-ivory-50"}`}>
                          {isSelected ? `✓ ${t("selected")}` : t("select")}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length > PAGE && (
          <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-4 h-11 rounded-full border border-sand-300 px-6 text-sm font-semibold text-navy-800 hover:bg-white">
            {showAll ? t("showFewer") : t("showAll", { n: filtered.length })}
          </button>
        )}
      </section>

      {steps.length > 0 && (
        <section className="mt-20">
          <p className={label}>{t("paymentPlan")}</p>
          <h2 className="font-display mt-1 text-[32px] text-navy-800">{t("payAsBuilt")}</h2>
          <ol className="relative mt-10 grid gap-8 sm:auto-cols-fr sm:grid-flow-col">
            <span aria-hidden="true" className="absolute inset-x-[10%] top-[30px] hidden h-[3px] bg-gold-300 sm:block" />
            {steps.map((s, i) => (
              <li key={s.id} className="relative flex flex-col items-center text-center">
                <span className={`font-display grid size-[60px] place-items-center rounded-full text-[17px] ring-4 ring-ivory-50 ${i === 0 ? "bg-gold-500 text-navy-800" : "bg-navy-800 text-white"}`}>{s.pct}%</span>
                <p className="font-display mt-4 text-[19px] text-navy-800">{s.label}</p>
                <p className="mt-1 text-sm text-stone-600">{i === 0 ? t("today") : s.due} · <Money eur={Math.round((price * s.pct) / 100)} /></p>
              </li>
            ))}
          </ol>
          {selected && <p className="mt-6 text-center text-sm text-stone-600">{t("planFor", { code: selected.code, price: eur(selected.priceEur) })}</p>}
        </section>
      )}
    </>
  );
}
