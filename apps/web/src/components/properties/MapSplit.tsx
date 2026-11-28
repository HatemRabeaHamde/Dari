"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { eur, tr, type Property } from "@/lib/api";
import { dariMapStyle, loadMapLibre } from "@/lib/map";
import { href, kEur, type SearchState } from "./filters";
import { Money } from "@/components/Money";

const MOROCCO_CENTER: [number, number] = [-7.99, 31.63];

const facts = (p: Property) => [p.beds && `${p.beds} bd`, p.baths && `${p.baths} ba`, p.areaM2 && `${p.areaM2} m²`].filter(Boolean).join(" · ");

export function MapSplit({ items, state, cityName }: { items: Property[]; state: SearchState; cityName: string }) {
  const t = useTranslations("Properties");
  const locale = useLocale();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; el: HTMLButtonElement }>());
  const [selected, setSelected] = useState<string | undefined>(items[0]?.ref);
  const [followMap, setFollowMap] = useState(true);
  const [ready, setReady] = useState(false);
  const follow = useRef(followMap);
  follow.current = followMap;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const stateRef = useRef(state);
  stateRef.current = state;

  const located = items.filter((p) => p.lat !== null && p.lng !== null);
  const preview = items.find((p) => p.ref === selected);

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let instance: MapLibreMap | undefined;
    (async () => {
      const [{ Map: MapCtor, NavigationControl }, style] = await Promise.all([loadMapLibre(), dariMapStyle()]);
      if (cancelled || !box.current) return;
      instance = new MapCtor({ container: box.current, style, center: MOROCCO_CENTER, zoom: 11.5, attributionControl: { compact: true }, cooperativeGestures: false });
      instance.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
      instance.on("moveend", (e) => {
        // Only moves the visitor made (not our own fitBounds) refresh the results.
        if (!follow.current || !(e as { originalEvent?: unknown }).originalEvent) return;
        const b = instance!.getBounds();
        const bbox = [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map((n) => n.toFixed(4)).join(",");
        router.replace(href(stateRef.current, { bbox, show: undefined }) as never, { scroll: false });
      });
      map.current = instance;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      instance?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Price pins follow the results.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    let alive = true;
    (async () => {
      const { Marker: MarkerCtor, LngLatBounds } = await loadMapLibre();
      if (!alive) return;
      for (const { marker } of markers.current.values()) marker.remove();
      markers.current.clear();
      for (const p of located) {
        const el = document.createElement("button");
        el.type = "button";
        el.textContent = kEur(p.priceEur);
        el.setAttribute("aria-label", `${tr(p.title, locale)}, ${eur(p.priceEur)}`);
        el.className = "dari-pin";
        el.addEventListener("click", () => setSelected(p.ref));
        el.dataset.active = String(p.ref === selectedRef.current);
        const marker = new MarkerCtor({ element: el, anchor: "bottom" }).setLngLat([p.lng!, p.lat!]).addTo(m);
        markers.current.set(p.ref, { marker, el });
      }
      // Frame the results, unless the visitor is the one who chose the area.
      if (!state.bbox && located.length) {
        const bounds = new LngLatBounds();
        for (const p of located) bounds.extend([p.lng!, p.lat!]);
        m.fitBounds(bounds, { padding: 70, maxZoom: 13.5, duration: 0 });
      }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, items]);

  // Highlight the selected pin.
  useEffect(() => {
    for (const [ref, { el }] of markers.current) el.dataset.active = String(ref === selected);
  }, [selected, items, ready]);

  function focus(p: Property) {
    setSelected(p.ref);
    if (p.lat !== null && p.lng !== null) map.current?.easeTo({ center: [p.lng, p.lat], duration: 500 });
  }

  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[470px_1fr]">
      <ul className="order-2 space-y-3 lg:order-1 lg:max-h-[588px] lg:overflow-y-auto lg:pe-1">
        {items.map((p) => (
          <li key={p.id}>
            <Link
              href={`/properties/${p.ref}` as never}
              prefetch
              transitionTypes={["nav-forward"]}
              onMouseEnter={() => focus(p)}
              onFocus={() => focus(p)}
              className={`flex gap-4 rounded-[16px] border bg-white p-2.5 transition ${p.ref === selected ? "border-[1.5px] border-gold-500" : "border-sand-300 hover:border-gold-300"}`}
            >
              <div className="relative h-[88px] w-[120px] shrink-0 overflow-hidden rounded-[12px] bg-ivory-100">
                {p.media[0] && <Image src={p.media[0].url} alt="" fill sizes="120px" className="object-cover" />}
              </div>
              <div className="min-w-0 py-1.5">
                <p className="font-display text-xl text-navy-800"><Money eur={p.priceEur} /></p>
                <p className="mt-1 truncate text-sm font-medium text-navy-800">{tr(p.title, locale)}</p>
                <p className="mt-1 truncate text-xs text-stone-600">{[tr(p.city.name, locale), facts(p)].filter(Boolean).join("  ·  ")}</p>
              </div>
            </Link>
          </li>
        ))}
        {!items.length && <li className="rounded-[16px] border border-dashed border-sand-300 p-8 text-center text-stone-600">{t("emptyArea")}</li>}
      </ul>

      <div className="relative order-1 h-[60vh] min-h-[360px] overflow-hidden rounded-[20px] bg-ivory-100 lg:sticky lg:top-[104px] lg:order-2 lg:h-[588px]">
        {/* h-full, not absolute: MapLibre sets position:relative on its container. */}
        <div ref={box} className="h-full w-full" />
        <label className="absolute start-5 top-5 z-10 flex cursor-pointer items-center gap-2 rounded-[16px] bg-white px-4 py-3 text-xs text-navy-800 shadow-[0_3px_9px_rgba(8,26,43,0.14)]">
          <input type="checkbox" checked={followMap} onChange={(e) => setFollowMap(e.target.checked)} className="size-4 accent-navy-800" />
          {t("searchAsMove")}
        </label>
        {state.bbox && (
          <Link href={href(state, { bbox: undefined }) as never} scroll={false} className="absolute end-5 top-5 z-10 rounded-[16px] bg-white px-4 py-3 text-xs font-semibold text-gold-700 shadow-[0_3px_9px_rgba(8,26,43,0.14)]">
            {t("showAllArea")}
          </Link>
        )}
        {preview && (
          <Link
            href={`/properties/${preview.ref}` as never}
            transitionTypes={["nav-forward"]}
            className="absolute bottom-5 start-5 z-10 flex w-[264px] max-w-[calc(100%-40px)] gap-3 rounded-[20px] bg-white p-2.5 shadow-[0_7px_22px_rgba(8,26,43,0.16)]"
          >
            <div className="relative size-20 shrink-0 overflow-hidden rounded-[16px] bg-ivory-100">
              {preview.media[0] && <Image src={preview.media[0].url} alt="" fill sizes="80px" className="object-cover" />}
            </div>
            <div className="min-w-0 py-1">
              <p className="font-display text-[17px] text-navy-800"><Money eur={preview.priceEur} /></p>
              <p className="truncate text-sm text-navy-800">{tr(preview.title, locale)}</p>
              <p className="mt-1.5 text-xs font-semibold tracking-[1.2px] text-gold-700">{t("viewHome")} →</p>
            </div>
          </Link>
        )}
        <span className="absolute bottom-[86px] start-5 z-10 hidden rounded-[16px] bg-white px-3 py-1.5 text-xs font-semibold text-navy-800 sm:block">{cityName}</span>
      </div>
    </div>
  );
}
