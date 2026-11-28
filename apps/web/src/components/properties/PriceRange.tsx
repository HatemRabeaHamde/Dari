"use client";
import { useState } from "react";
import { MAD_PER_EUR } from "@/lib/estimate";
import { FilterField, type FilterOption } from "./FilterSelect";
import { kEur, parseRange, PRICE_SLIDER_MAX, PRICE_STEP, rangeLabel } from "./filters";

export interface PriceRangeText {
  label: string;
  any: string;
  min: string;
  max: string;
  noMin: string;
  noMax: string;
  reset: string;
  done: string;
  mad: string; // "≈ {range} MAD"
  upTo: string; // "Up to {price}"
}

const grouped = (n: number) => n.toLocaleString("en-IE");
const digits = (s: string) => {
  const n = Number(s.replace(/[^\d]/g, ""));
  return s.trim() && Number.isFinite(n) ? n : undefined;
};
const madShort = (eur: number) => {
  const mad = eur * MAD_PER_EUR;
  return mad >= 1_000_000 ? `${(mad / 1_000_000).toFixed(1).replace(/\.0$/, "")}M` : `${Math.round(mad / 1000)}k`;
};

/**
 * Price filter: a two-handle slider, Min / Max fields (typed amounts in euros) and quick ranges.
 * Posts one `price` field as "min-max" (either side may be empty), the format the page already reads.
 */
export function PriceRange({ defaultValue = "", presets, text }: { defaultValue?: string; presets: FilterOption[]; text: PriceRangeText }) {
  const initial = parseRange(defaultValue);
  const [min, setMin] = useState<number | undefined>(initial.min);
  const [max, setMax] = useState<number | undefined>(initial.max);
  const [minText, setMinText] = useState(initial.min !== undefined ? grouped(initial.min) : "");
  const [maxText, setMaxText] = useState(initial.max !== undefined ? grouped(initial.max) : "");

  const value = min === undefined && max === undefined ? "" : `${min ?? ""}-${max ?? ""}`;
  const set = (lo: number | undefined, hi: number | undefined) => {
    if (lo !== undefined && hi !== undefined && lo > hi) [lo, hi] = [hi, lo];
    setMin(lo || undefined); // 0 means "no minimum"
    setMax(hi);
    setMinText(lo ? grouped(lo) : "");
    setMaxText(hi !== undefined ? grouped(hi) : "");
  };

  const lo = min ?? 0;
  const hi = max ?? PRICE_SLIDER_MAX;
  const pct = (n: number) => (Math.min(n, PRICE_SLIDER_MAX) / PRICE_SLIDER_MAX) * 100;
  const thumb =
    "pointer-events-none absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent outline-none " +
    "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-[22px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-navy-800 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_2px_6px_rgba(6,34,68,0.25)] [&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:scale-110 " +
    "[&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-navy-800 [&::-moz-range-thumb]:bg-white " +
    "focus-visible:[&::-webkit-slider-thumb]:ring-4 focus-visible:[&::-webkit-slider-thumb]:ring-gold-500/30";
  const field = "flex h-12 items-center gap-1.5 rounded-[14px] border border-sand-300 bg-white px-3.5 transition-colors focus-within:border-navy-800";

  return (
    <>
      <input type="hidden" name="price" value={value} disabled={!value} />
      <FilterField label={text.label} display={rangeLabel(value, text.any, (p) => text.upTo.replace("{price}", p))} active={Boolean(value)} wide>
        {({ close }) => (
          <div className="px-2 pb-2 pt-1 md:px-3 md:pt-3">
            {/* Two thumbs on one track; the gold part is the chosen range. Logical insets follow RTL. */}
            <div className="relative mx-[11px] h-[22px]">
              <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-sand-300/70" />
              <div className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-gold-500" style={{ insetInlineStart: `${pct(lo)}%`, insetInlineEnd: `${100 - pct(hi)}%` }} />
              <input type="range" aria-label={text.min} min={0} max={PRICE_SLIDER_MAX} step={PRICE_STEP} value={lo}
                onChange={(e) => set(Math.min(Number(e.target.value), hi - PRICE_STEP), max)} className={thumb} data-autofocus />
              <input type="range" aria-label={text.max} min={0} max={PRICE_SLIDER_MAX} step={PRICE_STEP} value={hi}
                onChange={(e) => {
                  const n = Math.max(Number(e.target.value), lo + PRICE_STEP);
                  set(min, n >= PRICE_SLIDER_MAX ? undefined : n);
                }} className={thumb} />
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-stone-600"><span>€0</span><span>{kEur(PRICE_SLIDER_MAX)}+</span></div>

            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[1.2px] text-stone-600">{text.min}
                <span className={`${field} mt-1.5`}>
                  <span className="text-[15px] text-stone-600">€</span>
                  <input inputMode="numeric" value={minText} placeholder={text.noMin} onChange={(e) => setMinText(e.target.value)} onBlur={() => set(digits(minText), max)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), set(digits(minText), max))}
                    className="w-full min-w-0 bg-transparent text-[15px] font-semibold normal-case tracking-normal text-navy-800 outline-none placeholder:font-normal placeholder:text-stone-600/70" />
                </span>
              </label>
              <span aria-hidden="true" className="mb-3.5 h-px w-3 bg-sand-300" />
              <label className="text-[11px] font-semibold uppercase tracking-[1.2px] text-stone-600">{text.max}
                <span className={`${field} mt-1.5`}>
                  <span className="text-[15px] text-stone-600">€</span>
                  <input inputMode="numeric" value={maxText} placeholder={text.noMax} onChange={(e) => setMaxText(e.target.value)} onBlur={() => set(min, digits(maxText))}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), set(min, digits(maxText)))}
                    className="w-full min-w-0 bg-transparent text-[15px] font-semibold normal-case tracking-normal text-navy-800 outline-none placeholder:font-normal placeholder:text-stone-600/70" />
                </span>
              </label>
            </div>
            <p className="mt-2 h-4 text-xs text-stone-600" aria-live="polite">
              {value && text.mad.replace("{range}", [min !== undefined ? madShort(min) : "0", max !== undefined ? madShort(max) : "∞"].join(" – "))}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button key={p.value} type="button" onClick={() => { const r = parseRange(p.value); set(r.min, r.max); }}
                  className={`h-9 rounded-full border px-3.5 text-[13px] transition-colors ${p.value === value ? "border-navy-800 bg-navy-800 font-semibold text-white" : "border-sand-300 text-navy-800 hover:border-navy-800"}`}>
                  <span dir="auto">{p.label}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-sand-300/70 pt-3">
              <button type="button" onClick={() => set(undefined, undefined)} disabled={!value} className="text-sm font-semibold text-navy-800 underline-offset-4 hover:underline disabled:text-stone-600/50 disabled:no-underline">{text.reset}</button>
              <button type="button" onClick={() => close()} className="h-10 rounded-full bg-navy-800 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-900">{text.done}</button>
            </div>
          </div>
        )}
      </FilterField>
    </>
  );
}
