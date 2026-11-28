"use client";
import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { estimate, MAD_PER_EUR, type Finishing } from "@/lib/estimate";
import { submitLead } from "@/lib/leads";
import "./Calculator.css";

const WA = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP ?? "31202390930"}`;
const k = (n: number) => `€${Math.round(n / 1000).toLocaleString("en-IE")}k`;
const full = (n: number) => `€${(Math.round(n / 1000) * 1000).toLocaleString("en-IE")}`;
const label = "text-xs font-semibold uppercase tracking-[1.68px] text-gold-300";
const interaction = "cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 disabled:cursor-default disabled:opacity-50";
const chip = (on: boolean) => `${interaction} min-h-11 rounded-full border px-4 py-2 text-sm font-semibold sm:px-5 ${on ? "border-white bg-white text-navy-800" : "border-white/35 text-white enabled:hover:border-gold-300 enabled:hover:bg-white/10"}`;
const BUILD_TYPES = ["villa", "house", "building", "renovation"] as const;

interface Draft { structure: boolean; finishing: boolean; level: Finishing; hasPlans: boolean; kind: (typeof BUILD_TYPES)[number] }

export function Calculator() {
  const t = useTranslations("Home.calc");
  const [d, setD] = useState<Draft>({ structure: true, finishing: true, level: "mid", hasPlans: false, kind: "villa" });
  const [area, setArea] = useState("250");
  const m2 = Number(area);
  const validArea = Number.isInteger(m2) && m2 >= 20 && m2 <= 5000;
  const e = estimate({ m2: validArea ? m2 : 0, ...d });
  const mad = (n: number) => ((n * MAD_PER_EUR) / 1_000_000).toFixed(1);
  const set = <K extends keyof Draft>(key: K, v: Draft[K]) => setD((p) => ({ ...p, [key]: v }));

  const tf = useTranslations("Forms");
  const [land, setLand] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (sending || !validArea) return;
    setError(null);
    if (!phone.trim()) return setError(tf("error.no_contact"));
    setSending(true);
    const res = await submitLead({
      kind: "quote_request",
      phone: phone.trim(),
      source: "home-calculator",
      payload: { land: land.trim() || null, ...d, m2, estimateMinEur: e.min, estimateMaxEur: e.max },
    });
    setSending(false);
    if (res.ok) setSent(true);
    else setError(tf(`error.${res.reason}`));
  }

  return (
    <section id="estimate" className="relative scroll-mt-24 overflow-hidden bg-navy-800 pb-[75px] pt-[72px] text-white">
      <Image src="/estimate/zellige.svg" alt="" fill className="pointer-events-none object-cover" />
      <div className="relative mx-auto max-w-[1214px] px-4 sm:px-6 text-center">
        <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
        <p className="mt-[9px] text-[13px] font-semibold uppercase tracking-[2.08px] text-gold-300">{t("eyebrow")}</p>
        <h2 className="font-display mt-1 text-[clamp(32px,3.4vw,48px)] leading-tight">{t("title")}</h2>
        <p className="mt-4 text-[17px] text-[#d1d4de]">{t("sub")}</p>

        <div className="mt-9 grid items-start gap-5 text-start lg:grid-cols-[minmax(0,1.16fr)_minmax(0,1fr)] lg:gap-7">
          <div className="flex flex-col rounded-3xl border border-[#14335c] bg-white/[0.06] p-5 sm:p-8">
            <label className={`${label} block`}>1 · {t("surface")}
              <span className="relative mt-3 block">
                <input type="number" min={20} max={5000} step={1} inputMode="numeric" value={area} onChange={(ev) => setArea(ev.target.value)} aria-invalid={!validArea} aria-describedby={!validArea ? "estimate-area-error" : undefined}
                  className="estimate-area h-[52px] w-full rounded-xl border border-white/20 bg-white/[0.08] ps-5 pe-14 text-[17px] font-semibold normal-case tracking-normal text-white outline-none transition-colors hover:border-white/45 focus:border-gold-300 aria-invalid:border-red-300" />
                <span className="pointer-events-none absolute end-6 top-1/2 -translate-y-1/2 text-[15px] font-normal normal-case tracking-normal text-[#d1d4de]">m²</span>
              </span>
            </label>
            {!validArea && <p id="estimate-area-error" className="mt-2 text-sm text-red-200">{t("areaError")}</p>}

            <p className={`${label} mt-7`}>2 · {t("need")}</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button type="button" disabled className={chip(false)}>{t("land")}</button>
              <button type="button" onClick={() => set("structure", !d.structure)} aria-pressed={d.structure} className={chip(d.structure)}>{d.structure ? "✓  " : ""}{t("structure")}</button>
              <button type="button" onClick={() => set("finishing", !d.finishing)} aria-pressed={d.finishing} className={chip(d.finishing)}>{d.finishing ? "✓  " : ""}{t("finishing")}</button>
            </div>

            <p className={`${label} mt-7`}>3 · {t("level")}</p>
            <div className="mt-3 grid grid-cols-3 rounded-[25px] bg-white/[0.08] p-1 text-[15px] font-semibold">
              {(["low", "mid", "high"] as const).map((l) => (
                <button key={l} type="button" onClick={() => set("level", l)} aria-pressed={d.level === l} className={`${interaction} min-h-[42px] rounded-[21px] px-2 ${d.level === l ? "bg-white text-navy-800" : "hover:bg-white/10"}`}>{t(l)}</button>
              ))}
            </div>

            <p className={`${label} mt-7`}>4 · {t("plans")}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[15px] font-semibold">
              <button type="button" onClick={() => set("hasPlans", true)} aria-pressed={d.hasPlans} className={chip(d.hasPlans)}>{t("yesPlans")}</button>
              <button type="button" onClick={() => set("hasPlans", false)} aria-pressed={!d.hasPlans} className={chip(!d.hasPlans)}>{t("notYet")}</button>
            </div>

            <p className={`${label} mt-7`}>5 · {t("buildWhat")}</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {BUILD_TYPES.map((b) => (
                <button key={b} type="button" onClick={() => set("kind", b)} aria-pressed={d.kind === b} className={chip(d.kind === b)}>{d.kind === b ? "✓  " : ""}{t(`kinds.${b}`)}</button>
              ))}
            </div>


          </div>

          <div className="rounded-3xl bg-ivory-50 p-5 text-navy-800 sm:p-8">
            <span className="inline-block h-[30px] rounded-[15px] bg-gold-300 px-8 text-xs font-semibold uppercase leading-[30px] tracking-[1.44px]">{t("prelim")}</span>
            <div aria-live="polite" aria-atomic="true">
              <div key={`${e.min}-${e.max}`} className="estimate-result mt-5">
                <p className="font-display flex flex-wrap items-baseline gap-x-2 text-[clamp(25px,3vw,38px)] leading-tight tabular-nums">
                  {e.max > 0 ? <><bdi>{full(e.min)}</bdi><span aria-hidden="true">–</span><bdi>{full(e.max)}</bdi></> : "—"}
                </p>
                {e.max > 0 && <p className="mt-2 text-base text-stone-600">≈ {mad(e.min)} – {mad(e.max)} {t("millionMad")}</p>}
              </div>
            </div>
            {validArea && e.lines.length > 0 && (
              <ul className="mt-6 text-[15px]">
                {e.lines.map((line) => (
                  <li key={line.key} className="flex flex-wrap justify-between gap-x-4 gap-y-1 border-b border-sand-300 py-3">
                    <span>{t(`line.${line.key}`, { m2, level: t(d.level) })}</span>
                    <bdi className="font-semibold">{k(line.min)} – {k(line.max)}</bdi>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-7 rounded-[14px] border border-gold-300 bg-white px-5 py-3.5 text-[13px] font-medium text-gold-700">ⓘ  {t("disclaimer")}</p>

            {sent ? (
              <div role="status" className="mt-7 rounded-[14px] bg-white p-5">
                <p className="font-display text-2xl">{tf("quoteSentTitle")}</p>
                <p className="mt-2 text-[15px] text-stone-600">{tf("quoteSentBody")}</p>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate>
                <div className="mt-7 grid gap-3 sm:grid-cols-2 sm:gap-4">
                  <label className="text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">{t("landLabel")}
                    <input value={land} onChange={(ev) => setLand(ev.target.value)} placeholder={t("landPh")} maxLength={120}
                      className="mt-[6px] h-[46px] w-full rounded-xl border border-sand-300 bg-white px-3.5 text-sm font-normal normal-case tracking-normal text-navy-800 outline-none transition-colors placeholder:text-stone-600 hover:border-gold-300 focus:border-gold-700" />
                  </label>
                  <label className="text-[11px] font-semibold uppercase tracking-[1.32px] text-gold-700">{t("yourWa")}
                    <input type="tel" required value={phone} onChange={(ev) => setPhone(ev.target.value)} placeholder="+31 6 …"
                      className="mt-[6px] h-[46px] w-full rounded-xl border border-sand-300 bg-white px-3.5 text-sm font-normal normal-case tracking-normal text-navy-800 outline-none transition-colors placeholder:text-stone-600 hover:border-gold-300 focus:border-gold-700" />
                  </label>
                </div>
                {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
                <button disabled={sending || !validArea} className={`${interaction} mt-5 flex min-h-[52px] w-full items-center justify-center rounded-[26px] bg-navy-800 px-4 py-2 text-[15px] font-semibold text-white enabled:hover:bg-navy-700`}>
                  {sending ? tf("sending") : `${t("cta")}  →`}
                </button>
              </form>
            )}
            <a href={WA} target="_blank" rel="noreferrer" className="mt-3 flex h-12 items-center justify-center rounded-3xl bg-whatsapp px-4 text-center text-[15px] font-semibold text-white transition-colors hover:bg-whatsapp-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700">{t("talk")}</a>
            <Link href="/services" className="mt-4 block text-center text-sm font-semibold text-gold-700">{t("exact")}  →</Link>
            <p className="mt-3 text-center text-xs text-stone-600">✓ {t("nocommit")}   ✓ {t("partners")}   ✓ {t("decide")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
