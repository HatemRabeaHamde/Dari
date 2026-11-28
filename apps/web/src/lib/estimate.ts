// Preliminary build-cost ranges (EUR per m²). SAMPLE VALUES reverse-engineered from the Figma example
// (250 m² · mid finishing · no plans → €185k–€240k). The business must confirm real rates before launch.
export type Finishing = "low" | "mid" | "high";

const STRUCTURE: [number, number] = [440, 560];
const FINISHING: Record<Finishing, [number, number]> = { low: [150, 220], mid: [240, 320], high: [400, 550] };
const PLANS: [number, number] = [60, 80];
export const MAD_PER_EUR = 10.8; // indicative only

export interface EstimateInput { m2: number; structure: boolean; finishing: boolean; level: Finishing; hasPlans: boolean }
export interface Line { key: "structure" | "finishing" | "plans"; min: number; max: number }

export function estimate(i: EstimateInput) {
  const lines: Line[] = [];
  const add = (key: Line["key"], r: [number, number]) => lines.push({ key, min: r[0] * i.m2, max: r[1] * i.m2 });
  if (i.structure) add("structure", STRUCTURE);
  if (i.finishing) add("finishing", FINISHING[i.level]);
  if (!i.hasPlans && (i.structure || i.finishing)) add("plans", PLANS);
  const min = lines.reduce((s, l) => s + l.min, 0);
  const max = lines.reduce((s, l) => s + l.max, 0);
  return { lines, min, max };
}
