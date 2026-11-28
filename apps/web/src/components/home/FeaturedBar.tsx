"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import "./FeaturedBar.css";
import { Money } from "@/components/Money";

interface Featured {
  ref: string;
  title: string;
  city: string;
  priceEur: number;
  photo?: string;
}

const fallback = "/home/riad-courtyard.jpg";
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToPlaybackPreferences(update: () => void) {
  const preference = window.matchMedia(motionQuery);
  preference.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  return () => {
    preference.removeEventListener("change", update);
    document.removeEventListener("visibilitychange", update);
  };
}

function canAutoplay() {
  return !document.hidden && !window.matchMedia(motionQuery).matches;
}

export function FeaturedBar({ children, items, labels }: {
  children: ReactNode;
  items: Featured[];
  labels: { nowShowing: string; view: string; pause: string; play: string };
}) {
  const [selection, setSelection] = useState({ active: 0, previous: 0 });
  const [requested, setRequested] = useState(0);
  const [ready, setReady] = useState<Record<string, "loaded" | "failed">>({});
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const autoplay = useSyncExternalStore(subscribeToPlaybackPreferences, canAutoplay, () => false);

  const active = selection.active % Math.max(items.length, 1);
  const current = items[active];
  const requestedIndex = requested % Math.max(items.length, 1);
  const nextPhoto = items[requestedIndex]?.photo;
  const nextReady = !nextPhoto || Boolean(ready[nextPhoto]);
  const currentReady = !current?.photo || Boolean(ready[current.photo]);
  const following = (active + 1) % Math.max(items.length, 1);

  useEffect(() => {
    if (active === requestedIndex || !nextReady) return;
    const frame = requestAnimationFrame(() => setSelection({ active: requestedIndex, previous: active }));
    return () => cancelAnimationFrame(frame);
  }, [active, requestedIndex, nextReady]);

  const running = autoplay && !paused && !focused && currentReady;

  return (
    <section className="relative isolate z-10 flex min-h-svh flex-col bg-navy-800 text-white"
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}>
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        {!items.length && <Image src={fallback} alt="" fill preload sizes="100vw" className="object-cover" />}
        {items.map(({ ref, photo }, i) => {
          if (i !== active && i !== selection.previous && i !== requestedIndex && (i !== following || !currentReady)) return null;
          const source = photo && ready[photo] !== "failed" ? photo : fallback;
          const incoming = i === active && active !== selection.previous;
          const underneath = i === selection.previous && active !== selection.previous;
          const shown = i === active || underneath;
          return (
            <div key={ref} className={`absolute inset-0 ${shown ? "visible" : "invisible"} ${incoming ? "z-10 dari-hero-incoming" : ""}`}>
              <Image src={source} alt="" fill preload={i === 0} loading={i === 0 ? undefined : "eager"}
                fetchPriority={i !== 0 && i === following && i !== requestedIndex ? "low" : undefined} sizes="100vw"
                className="object-cover"
                onLoad={() => {
                  if (photo === source) setReady((previous) => ({ ...previous, [photo]: "loaded" }));
                }}
                onError={() => {
                  if (photo === source) setReady((previous) => ({ ...previous, [photo]: "failed" }));
                }} />
            </div>
          );
        })}
        <div className="absolute inset-0 z-20 bg-[linear-gradient(180deg,rgba(5,23,46,0.52)_0%,rgba(5,23,46,0.40)_60%,rgba(5,23,46,0.58)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 z-20 h-[25%] min-h-40 bg-gradient-to-b from-navy-900/0 to-navy-900/75" />
      </div>
      {children}
      {current && (
        <div className="relative shrink-0 px-4 pb-2.5 sm:px-6">
          <div className="mx-auto flex max-w-page items-center justify-center gap-4 md:justify-between">
            <div key={current.ref} className={`hidden items-center gap-4 rounded-[20px] p-3 pe-4 md:flex dari-hero-caption`}>
              <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-white/20">
                {current.photo && ready[current.photo] !== "failed" && <Image src={current.photo} alt="" fill sizes="56px" className="object-cover" />}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-gold-300">{labels.nowShowing}</p>
                <p className="font-display text-lg">{current.title}{current.city ? `, ${current.city}` : ""}</p>
              </div>
              <p className="ms-3 whitespace-nowrap font-semibold"><Money eur={current.priceEur} /></p>
              <Link href={`/properties/${encodeURIComponent(current.ref)}`} className="ms-3 flex h-10 items-center whitespace-nowrap rounded-full border border-white/50 px-[18px] text-sm font-semibold transition-colors hover:border-white hover:bg-white/10">{labels.view} →</Link>
            </div>
            {items.length > 1 && (
              <div className="flex items-center gap-3 rounded-full bg-navy-900/35 px-3 backdrop-blur-sm md:bg-transparent md:px-0 md:backdrop-blur-none">
                <span className="font-semibold">{String(active + 1).padStart(2, "0")}</span>
                <span className="text-white/60">/ {String(items.length).padStart(2, "0")}</span>
                <div className="ms-4 flex gap-2">
                  {items.map((item, i) => (
                    <button key={item.ref} type="button" aria-label={item.title} aria-pressed={active === i} onClick={() => setRequested(i)} className="flex h-11 w-6 items-center rounded-md focus-visible:outline-2 focus-visible:outline-gold-300 lg:w-11">
                      <span aria-hidden="true" className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/30">
                        {i < active && <span className="absolute inset-0 bg-gold-300/60" />}
                        {i === active && (
                          <span
                            className={`absolute inset-0 origin-left rounded-full bg-gold-300 rtl:origin-right dari-hero-progress`}
                            style={{ animationPlayState: running ? "running" : "paused" }}
                            onAnimationEnd={() => setRequested((pending) => pending === active ? (active + 1) % items.length : pending)}
                          />
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => { setPaused((value) => !value); setFocused(false); }} aria-label={paused ? labels.play : labels.pause}
                  className="grid size-9 place-items-center rounded-full text-sm hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-gold-300 motion-reduce:hidden">
                  <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
