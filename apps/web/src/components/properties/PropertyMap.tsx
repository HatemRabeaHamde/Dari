"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import { circlePolygon, dariMapStyle, loadMapLibre } from "@/lib/map";

/** Radius of the "approximate area" circle. The exact address is only shared before a visit. */
const AREA_RADIUS_M = 600;

/**
 * Figma 1.5 "Location": where the home is, without giving away the door.
 * Shows a soft circle around the (already rounded) coordinates, never a pin on the exact spot.
 * The map loads only when the section scrolls into view, and page scrolling is never captured.
 */
export function PropertyMap({ lat, lng, label, place, note }: { lat: number; lng: number; label: string; place: string; note?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => entry?.isIntersecting && setVisible(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !box.current) return;
    let map: import("maplibre-gl").Map | undefined;
    let cancelled = false;
    (async () => {
      const [{ Map: MapCtor, NavigationControl, Marker }, style] = await Promise.all([loadMapLibre(), dariMapStyle()]);
      if (cancelled || !box.current) return;
      map = new MapCtor({
        container: box.current,
        style,
        center: [lng, lat],
        zoom: 13.6,
        cooperativeGestures: true, // ctrl/⌘ + scroll (two fingers on phones) to move the map; normal scrolling moves the page
        attributionControl: { compact: true },
      });
      map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
      // The Dari mark at the centre of the area (the area's centre, not the home's door).
      const mark = document.createElement("span");
      mark.className = "dari-area-mark";
      mark.innerHTML = '<img src="/icons/diamond-gold.svg" alt="" width="18" height="18" />';
      new Marker({ element: mark }).setLngLat([lng, lat]).addTo(map);
      map.on("load", () => {
        map!.addSource("area", { type: "geojson", data: circlePolygon([lng, lat], AREA_RADIUS_M) });
        map!.addLayer({ id: "area-fill", type: "fill", source: "area", paint: { "fill-color": "#cc9325", "fill-opacity": 0.16 } });
        map!.addLayer({ id: "area-line", type: "line", source: "area", paint: { "line-color": "#cc9325", "line-width": 2, "line-dasharray": [2, 2] } });
      });
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [visible, lat, lng]);

  return (
    <div className="relative mt-6 h-[320px] overflow-hidden rounded-[24px] bg-ivory-100">
      {/* h-full, not absolute: MapLibre sets position:relative on its container. */}
      <div ref={box} className="h-full w-full" role="img" aria-label={label} />
      <div className="pointer-events-none absolute start-6 top-6 rounded-[16px] bg-white px-5 py-3 shadow-[0_3px_9px_rgba(8,26,43,0.14)]">
        <p className="text-sm font-semibold text-navy-800">{place}</p>
        {note && <p className="mt-0.5 text-xs text-stone-600">{note}</p>}
      </div>
    </div>
  );
}
