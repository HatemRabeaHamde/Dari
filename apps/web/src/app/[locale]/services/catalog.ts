export type IconName = "doc" | "compass" | "plans" | "helmet" | "person" | "tile";
export type Service = { n: string; name: string; short: string; desc: string; time: string; icon: IconName };
export type Category = { id: string; n: string; name: string; duration: string; intro: string; image: string; services: Service[] };

export const categories: Category[] = [
  {
    id: "land", n: "01", name: "Land & legal", duration: "2–6 weeks", image: "/photos/land-coast.jpg",
    intro: "Before you buy or build, we check the land is really yours to use. Papers, limits and the notary, done right.",
    services: [
      { n: "01", name: "Title check (titre foncier)", short: "Title check", desc: "Make sure the land and its papers are clean.", time: "1–2 weeks", icon: "doc" },
      { n: "02", name: "Surveying & boundaries", short: "Surveying", desc: "A surveyor measures the plot and marks its limits.", time: "1–3 weeks", icon: "compass" },
      { n: "03", name: "Notary", short: "Notary", desc: "Signs the purchase and registers it.", time: "2–4 weeks", icon: "doc" },
      { n: "04", name: "Land search", short: "Land search", desc: "Plots that match your budget and city.", time: "2–6 weeks", icon: "compass" },
    ],
  },
  {
    id: "design", n: "02", name: "Design & permits", duration: "2–4 months", image: "/photos/plans.jpg",
    intro: "An architect we know draws your home and files the permit. We follow it at the town hall, so you don’t have to.",
    services: [
      { n: "05", name: "Architect (plans & permit)", short: "Architect", desc: "Plans, 3D views and the permit file.", time: "4–8 weeks", icon: "plans" },
      { n: "06", name: "Structure study (BET)", short: "Structure study", desc: "Calculates the structure so it is safe.", time: "2–4 weeks", icon: "plans" },
      { n: "07", name: "Soil study", short: "Soil study", desc: "Tests the ground before the foundations.", time: "1–2 weeks", icon: "compass" },
      { n: "08", name: "Permit filing & follow-up", short: "Permit filing", desc: "Files the permit and follows it at the town hall.", time: "1–3 months", icon: "doc" },
    ],
  },
  {
    id: "construction", n: "03", name: "Construction", duration: "8–14 months", image: "/photos/villa-atlas.jpg",
    intro: "A contractor we trust builds your home. Dari visits the site every week and sends you photos on WhatsApp.",
    services: [
      { n: "09", name: "General contractor", short: "Contractor", desc: "Builds the structure and the walls.", time: "6–12 months", icon: "helmet" },
      { n: "10", name: "Site follow-up", short: "Site follow-up", desc: "Weekly visits and photo updates on WhatsApp.", time: "Whole build", icon: "person" },
      { n: "11", name: "Plumbing & electricity", short: "Plumbing & electricity", desc: "Water and power networks and connections.", time: "4–8 weeks", icon: "helmet" },
      { n: "12", name: "Pool", short: "Pool", desc: "Design and build of the pool.", time: "6–10 weeks", icon: "tile" },
    ],
  },
  {
    id: "finishing", n: "04", name: "Finishing & craft", duration: "2–5 months", image: "/photos/riad-door.jpg",
    intro: "Zellige, tadelakt and woodwork by Moroccan craftsmen, plus the everyday finishes that make it home.",
    services: [
      { n: "13", name: "Zellige", short: "Zellige", desc: "Hand-cut tiles by maalem craftsmen.", time: "3–8 weeks", icon: "tile" },
      { n: "14", name: "Tadelakt", short: "Tadelakt", desc: "Smooth lime plaster for baths and walls.", time: "2–4 weeks", icon: "tile" },
      { n: "15", name: "Kitchen & joinery", short: "Kitchen & joinery", desc: "Kitchen, doors, cupboards and wood.", time: "4–8 weeks", icon: "plans" },
      { n: "16", name: "Painting & flooring", short: "Painting & flooring", desc: "Walls, floors and final touches.", time: "2–6 weeks", icon: "tile" },
    ],
  },
  {
    id: "handover", n: "05", name: "Handover & after", duration: "2–4 weeks", image: "/photos/villa-pool.jpg",
    intro: "We check every detail before you get the keys, and we stay with you after you move in.",
    services: [
      { n: "17", name: "Final inspection", short: "Final inspection", desc: "We check everything before you sign.", time: "1 week", icon: "compass" },
      { n: "18", name: "Utilities & papers", short: "Utilities & papers", desc: "Water, power and the habitation certificate.", time: "2–4 weeks", icon: "doc" },
      { n: "19", name: "Maintenance", short: "Maintenance", desc: "Repairs and care while you are abroad.", time: "Ongoing", icon: "helmet" },
    ],
  },
];

export const allServices = categories.flatMap((c) => c.services.map((s) => ({ ...s, category: c.id })));
