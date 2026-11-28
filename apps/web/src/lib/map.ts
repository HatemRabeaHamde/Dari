import type { StyleSpecification } from "maplibre-gl";

/** OpenFreeMap: free vector tiles, no API key, fine for production use. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/positron";

/**
 * Loads MapLibre with its worker served from public/ (copied there by
 * next.config.ts when Next starts, because the bundler can't resolve it).
 */
export async function loadMapLibre() {
  const maplibre = await import("maplibre-gl");
  maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
  return maplibre;
}

let cachedStyle: Promise<StyleSpecification> | undefined;

/** The neutral "positron" style recoloured into the Dari palette (ivory ground, sand roads, soft greens). */
export function dariMapStyle(): Promise<StyleSpecification> {
  cachedStyle ??= (async () => {
    const style = (await (await fetch(STYLE_URL)).json()) as StyleSpecification;
    const paint: Record<string, Record<string, unknown>> = {
      background: { "background-color": "#faf7f1" },
      park: { "fill-color": "#dfe7d5" },
      landcover_wood: { "fill-color": "#dfe7d5" },
      water: { "fill-color": "#cfdde3" },
      landuse_residential: { "fill-color": "#f4efe6" },
      building: { "fill-color": "#efe8db", "fill-outline-color": "#e3d9c6" },
      highway_minor: { "line-color": "#ece2cf" },
      highway_major_casing: { "line-color": "#e2d4b8" },
      highway_major_inner: { "line-color": "#fffaf1" },
      highway_motorway_casing: { "line-color": "#e2d4b8" },
      highway_motorway_inner: { "line-color": "#fffaf1" },
    };
    for (const layer of style.layers) {
      const p = paint[layer.id];
      const l = layer as { paint?: Record<string, unknown> };
      if (p) l.paint = { ...l.paint, ...p };
      if (layer.type === "symbol") l.paint = { ...l.paint, "text-color": "#6b6458", "text-halo-color": "#faf7f1" };
    }
    return style;
  })();
  return cachedStyle;
}

/** A circle of `radiusM` metres around a point, as a GeoJSON polygon (for "approximate area" maps). */
export function circlePolygon([lng, lat]: [number, number], radiusM: number, steps = 64) {
  const dLat = radiusM / 111_320;
  const dLng = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180));
  const ring = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * 2 * Math.PI;
    return [lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)];
  });
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [ring] } };
}
