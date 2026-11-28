"use client";

import { useEffect, useId, useRef, useState } from "react";
import { kEur } from "@/components/properties/filters";
import "./HeroBudgetRange.css";

const ceiling = 1_000_000;
const step = 25_000;

export function HeroBudgetRange({ label, minimumLabel, maximumLabel, any, locale }: {
  label: string; minimumLabel: string; maximumLabel: string; any: string; locale: string;
}) {
  const [minimum, setMinimum] = useState(0);
  const [maximum, setMaximum] = useState(500_000);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);
  const currency = new Intl.NumberFormat(locale === "ary" ? "ar-MA" : locale, {
    style: "currency", currency: "EUR", maximumFractionDigits: 0,
  });
  const low = currency.format(minimum);
  const high = maximum === ceiling ? any : currency.format(maximum);

  return (
    <div ref={root} className={`relative min-w-0 lg:flex-[1.25] ${open ? "z-30" : ""}`} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(!open)} className={`flex min-h-14 w-full cursor-pointer items-center rounded-[22px] px-3.5 py-2 text-start text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 lg:rounded-full lg:px-4 ${open ? "bg-white/15" : "hover:bg-white/10"}`}>
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-[.1em] text-white/82 lg:text-[13px]">{label}</span>
          <span className="mt-1 flex items-center gap-2 text-[15px] font-medium leading-tight lg:text-base"><span className="truncate"><bdi>{kEur(minimum)}</bdi> – <bdi>{maximum === ceiling ? any : kEur(maximum)}</bdi></span>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-3.5 shrink-0 text-white/80 motion-safe:transition-transform" style={{ rotate: open ? "180deg" : undefined }}>
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </button>
      {/* The listings page reads one "price" field as "min-max" (either side may be empty). */}
      <input type="hidden" name="price" value={`${minimum || ""}-${maximum === ceiling ? "" : maximum}`} disabled={!minimum && maximum === ceiling} />
      {open && <div id={panelId} className="absolute bottom-full end-0 mb-2 lg:bottom-auto lg:top-full lg:mb-0 lg:mt-2 w-[min(17rem,calc(100vw-4rem))] rounded-[18px] border border-sand-300 bg-ivory-50 p-4 text-navy-800 shadow-xl">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div><p className="text-stone-600">{minimumLabel}</p><p className="mt-1 font-semibold"><bdi>{low}</bdi></p></div>
          <div className="text-end"><p className="text-stone-600">{maximumLabel}</p><p className="mt-1 font-semibold"><bdi>{high}</bdi></p></div>
        </div>
        <div className="relative mx-2 mt-3 h-10">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-sand-300">
            <span className="absolute inset-y-0 rounded-full bg-gold-500"
              style={{ insetInlineStart: `${minimum / ceiling * 100}%`, insetInlineEnd: `${100 - maximum / ceiling * 100}%` }} />
          </div>
          <input type="range" min={0} max={ceiling} step={step} value={minimum} aria-label={minimumLabel} aria-valuetext={low}
            onChange={(event) => setMinimum(Math.min(event.target.valueAsNumber, maximum - step))}
            className="hero-budget-thumb absolute start-[-9px] top-0 h-full w-[calc(100%+18px)]" />
          <input type="range" min={0} max={ceiling} step={step} value={maximum} aria-label={maximumLabel} aria-valuetext={high}
            onChange={(event) => setMaximum(Math.max(event.target.valueAsNumber, minimum + step))}
            className="hero-budget-thumb absolute start-[-9px] top-0 h-full w-[calc(100%+18px)]" />
        </div>
      </div>}
    </div>
  );
}
