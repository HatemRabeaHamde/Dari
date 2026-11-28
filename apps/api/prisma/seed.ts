import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const cities = [
  { slug: 'marrakech', name: { en: 'Marrakech', fr: 'Marrakech', ar: 'مراكش' } },
  { slug: 'agadir', name: { en: 'Agadir', fr: 'Agadir', ar: 'أكادير' } },
  { slug: 'casablanca', name: { en: 'Casablanca', fr: 'Casablanca', ar: 'الدار البيضاء' } },
  { slug: 'tangier', name: { en: 'Tangier', fr: 'Tanger', ar: 'طنجة' } },
  { slug: 'fes', name: { en: 'Fes', fr: 'Fès', ar: 'فاس' } },
];

const HOUR = 3_600_000;
/** Design photos used as galleries: each home shows its own cover first, then the others. */
const PHOTOS = ['villa-palmeraie', 'riad-mouassine', 'villa-atlas', 'living-room-sea', 'house-marshan', 'apartment-anfa', 'riad-medina'];
const galleryOf = (cover: string) => [cover, ...PHOTOS.filter((p) => p !== cover)];
/** Text from the Figma property page (1.5) for the villa it shows. */
const DETAILS: Record<string, { description?: string; builtYear?: number; locationNote?: string; video?: string }> = {
  'DR-2041': {
    description: 'A calm family villa in the Palmeraie, 15 minutes from the Medina. Four bedrooms with their own bathrooms, a living room that opens onto the garden, and a private pool with a covered terrace. Visited and checked by the Dari team.',
    builtYear: 2019,
    locationNote: '15 min to the Medina · 25 min to the airport',
    video: 'villa',
  },
  'DR-2043': { video: 'medina-riad' },
  'DR-2045': { builtYear: 1920, locationNote: '5 min walk to Jemaa el-Fna' },
  'DR-2046': { builtYear: 2021, locationNote: '30 min to the Medina · views of the Atlas' },
  'DR-2042': { builtYear: 2016, locationNote: '5 min to the Corniche', video: 'anfa-apartment' },
};
// DEMO DATA taken from the Figma "Latest homes" section. Photos are design assets in apps/web/public/photos.
const homes = [
  { ref: 'DR-2041', type: 'villa', city: 'marrakech', district: 'Palmeraie', price: 685000, beds: 4, baths: 4, area: 380, plot: 1200, title: 'Villa with pool, Palmeraie', photo: 'villa-palmeraie', ageH: 5, hero: 2, lat: 31.6695, lng: -7.9655, features: ['Private pool', 'Garden', 'Covered terrace', 'Air conditioning', 'Parking', 'Guest room'] },
  { ref: 'DR-2042', type: 'apartment', city: 'casablanca', district: 'Anfa', price: 290000, beds: 3, baths: 2, area: 145, plot: null, title: 'Sea-view apartment, Anfa', photo: 'apartment-anfa', ageH: 8, hero: 3, lat: 33.5949, lng: -7.6681, features: ['Sea view', 'Parking'] },
  { ref: 'DR-2043', type: 'riad', city: 'fes', district: 'Medina', price: 240000, beds: 5, baths: 4, area: 260, plot: null, title: 'Riad with patio, Medina', photo: 'riad-medina', ageH: 50, hero: 4, lat: 34.0642, lng: -4.9739, features: ['Patio', 'Roof terrace'] },
  { ref: 'DR-2044', type: 'house', city: 'tangier', district: 'Marshan', price: 410000, beds: 3, baths: 3, area: 210, plot: null, title: 'House with terrace, Marshan', photo: 'house-marshan', ageH: 10, lat: 35.7889, lng: -5.8226, features: ['Terrace', 'Sea view'] },
  { ref: 'DR-2045', type: 'riad', city: 'marrakech', district: 'Mouassine', price: 360000, beds: 4, baths: 4, area: 220, plot: null, title: 'Restored riad, Mouassine', photo: 'riad-mouassine', ageH: 74, hero: 1, lat: 31.6319, lng: -7.9918, features: ['Patio', 'Roof terrace'] },
  { ref: 'DR-2046', type: 'villa', city: 'marrakech', district: "Route de l'Ourika", price: 520000, beds: 4, baths: 3, area: 300, plot: 900, title: 'Villa near the Atlas', photo: 'villa-atlas', ageH: 12, lat: 31.5732, lng: -7.9512, features: ['Garden', 'Parking'] },
  // The other Marrakech homes from the Figma list and map screens (1.4 / 1.4b).
  { ref: 'DR-2047', type: 'riad', city: 'marrakech', district: 'Medina', price: 410000, beds: 5, baths: 5, area: 260, plot: null, title: 'Riad with roof terrace', photo: 'riad-medina', ageH: 200, lat: 31.6263, lng: -7.9852, features: ['Roof terrace', 'Patio', 'Fountain'] },
  { ref: 'DR-2048', type: 'villa', city: 'marrakech', district: 'Amelkis', price: 640000, beds: 4, baths: 4, area: 350, plot: 1000, title: 'Villa with garden', photo: 'villa-palmeraie', ageH: 30, lat: 31.6012, lng: -7.9371, features: ['Garden', 'Private pool', 'Golf view'] },
  { ref: 'DR-2049', type: 'riad', city: 'marrakech', district: 'Kasbah', price: 295000, beds: 3, baths: 3, area: 180, plot: null, title: 'Riad with patio, Kasbah', photo: 'riad-mouassine', ageH: 170, lat: 31.6178, lng: -7.9889, features: ['Patio', 'Plunge pool'] },
  { ref: 'DR-2050', type: 'apartment', city: 'marrakech', district: 'Hivernage', price: 240000, beds: 2, baths: 2, area: 140, plot: null, title: 'Apartment with pool view', photo: 'living-room-sea', ageH: 60, lat: 31.6234, lng: -8.0163, features: ['Shared pool', 'Elevator', 'Parking'] },
  { ref: 'DR-2051', type: 'villa', city: 'marrakech', district: 'Targa', price: 598000, beds: 5, baths: 4, area: 420, plot: 1100, title: 'Family villa, Targa', photo: 'house-marshan', ageH: 20, lat: 31.6521, lng: -8.0392, features: ['Garden', 'Private pool', 'Guest room'] },
] as const;

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed: this script deletes all properties.');
  await prisma.propertyMedia.deleteMany();
  await prisma.property.deleteMany();
  for (const c of cities) await prisma.city.upsert({ where: { slug: c.slug }, update: { name: c.name }, create: c });

  for (const [i, h] of homes.entries()) {
    const city = await prisma.city.findUniqueOrThrow({ where: { slug: h.city } });
    const photos = galleryOf(h.photo);
    if (h.ref === 'DR-2043') photos.splice(1, 0, 'riad-door');
    const video = DETAILS[h.ref]?.video;
    await prisma.property.create({
      data: {
        ref: h.ref, type: h.type, status: 'online', cityId: city.id, district: h.district,
        priceEur: h.price, beds: h.beds, baths: h.baths, areaM2: h.area, plotM2: h.plot,
        features: [...h.features], featuredRank: i < 6 ? i + 1 : null, heroRank: 'hero' in h ? h.hero : null, lat: h.lat, lng: h.lng,
        title: { en: h.title },
        description: { en: DETAILS[h.ref]?.description ?? `${h.title}. Checked by the Dari team. Demo data.` },
        builtYear: DETAILS[h.ref]?.builtYear ?? null,
        locationNote: DETAILS[h.ref]?.locationNote ? { en: DETAILS[h.ref]!.locationNote! } : undefined,
        createdAt: new Date(Date.now() - h.ageH * HOUR),
        media: {
          create: [
            ...photos.map((photo, position) => ({ kind: 'image', url: `/photos/${photo}.jpg`, position })),
            ...(video
              ? [{ kind: 'video', url: `/videos/demo-${video}-tour.mp4`, posterUrl: `/videos/demo-${video}-tour-poster.jpg`, position: photos.length }]
              : []),
          ],
        },
      },
    });
  }
  console.log('seeded', homes.length, 'properties');
  await seedProjects();
}
// DEMO DATA from the Figma "2.1 Properties · Off-plan" and "2.2 Off-plan project" screens.
const GALLERY = ['villa-atlas', 'house-marshan', 'villa-palmeraie', 'apartment-anfa', 'living-room-sea', 'riad-medina', 'riad-mouassine'];
/** Demo photos from the Figma design, rotated so each project starts on a different one. */
const galleryFor = (i: number) => Array.from({ length: 5 }, (_, k) => `/photos/${GALLERY[(i + k) % GALLERY.length]}.jpg`);

const projects = [
  { slug: 'palm-residences', name: 'Palm Residences', city: 'marrakech', district: 'Targa', developer: 'Atlas Promo', delivery: 'Q4 2027', progress: 62, beds: [2, 4], total: 48, left: 12, from: 145000, status: 'selling', plan: ['Dec 2026', 'Apr 2027', 'Jun 2027', 'Q4 2027'] },
  { slug: 'atlantic-terraces', name: 'Atlantic Terraces', city: 'agadir', district: 'Founty', developer: 'Sud Habitat', delivery: 'Q2 2027', progress: 78, beds: [3, 3], total: 20, left: 5, from: 210000, status: 'selling', plan: ['Oct 2026', 'Jan 2027', 'Apr 2027', 'Q2 2027'] },
  { slug: 'medina-gardens', name: 'Medina Gardens', city: 'fes', district: "Route d'Imouzzer", developer: 'Fes Patrimoine', delivery: 'Q1 2028', progress: 35, beds: [1, 3], total: 64, left: 30, from: 98000, status: 'selling', plan: ['Mar 2027', 'Aug 2027', 'Nov 2027', 'Q1 2028'] },
  { slug: 'anfa-skyline', name: 'Anfa Skyline', city: 'casablanca', district: 'Anfa', developer: 'Anfa Dev', delivery: 'Q3 2027', progress: 55, beds: [2, 3], total: 90, left: 22, from: 260000, status: 'selling', plan: ['Jan 2027', 'Apr 2027', 'Jul 2027', 'Q3 2027'] },
  { slug: 'ourika-villas', name: 'Ourika Villas', city: 'marrakech', district: 'Ourika', developer: 'Ourika Habitat', delivery: 'Q4 2027', progress: 40, beds: [4, 4], total: 12, left: 7, from: 320000, status: 'selling', plan: ['Feb 2027', 'May 2027', 'Aug 2027', 'Q4 2027'] },
  { slug: 'tangier-bay', name: 'Tangier Bay', city: 'tangier', district: 'Malabata', developer: 'Nord Invest', delivery: 'Q2 2028', progress: 20, beds: [2, 2], total: 70, left: 51, from: 175000, status: 'paused', plan: ['Jun 2027', 'Oct 2027', 'Feb 2028', 'Q2 2028'] },
] as const;

/** The units shown in the Figma unit table for Palm Residences. */
const palmUnits = [
  { code: 'B-204', bedrooms: 2, sizeM2: 96, floor: 2, view: 'Pool', priceEur: 145000, status: 'available' },
  { code: 'B-305', bedrooms: 2, sizeM2: 98, floor: 3, view: 'Atlas', priceEur: 152000, status: 'available' },
  { code: 'C-102', bedrooms: 3, sizeM2: 128, floor: 1, view: 'Garden', priceEur: 189000, status: 'reserved' },
  { code: 'C-401', bedrooms: 3, sizeM2: 131, floor: 4, view: 'Atlas', priceEur: 204000, status: 'available' },
  { code: 'A-PH1', bedrooms: 4, sizeM2: 176, floor: 5, view: 'Panoramic', priceEur: 268000, status: 'available' },
] as const;

async function seedProjects() {
  await prisma.project.deleteMany();
  await prisma.developer.deleteMany();

  for (const [index, p] of projects.entries()) {
    const city = await prisma.city.findUniqueOrThrow({ where: { slug: p.city } });
    const developer = await prisma.developer.create({ data: { name: p.developer, checkedAt: new Date() } });

    // Fill the rest of the building so totals and "units left" match the design.
    const fixed = p.slug === 'palm-residences' ? palmUnits : [];
    const units: { code: string; bedrooms: number; sizeM2: number; floor: number; view: string | null; priceEur: number; status: 'available' | 'reserved' | 'sold' }[] = [...fixed];
    const fixedLeft = fixed.filter((u) => u.status === 'available').length;
    for (let i = units.length; i < p.total; i++) {
      const bedrooms = p.beds[0] + (i % (p.beds[1] - p.beds[0] + 1));
      const n = i - fixed.length;
      units.push({
        code: `${String.fromCharCode(65 + (i % 4))}-${100 + i}`,
        bedrooms,
        sizeM2: 50 + bedrooms * 28 + (i % 5) * 3,
        floor: 1 + (i % 5),
        view: ['Garden', 'Pool', 'City', 'Sea', 'Atlas'][i % 5],
        priceEur: p.from + (bedrooms - p.beds[0]) * 40000 + (i % 7) * 2500,
        status: n < p.left - fixedLeft ? 'available' : 'sold',
      });
    }

    await prisma.project.create({
      data: {
        slug: p.slug, name: p.name, status: p.status, cityId: city.id, district: p.district, developerId: developer.id,
        description: { en: `${p.name}: ${p.beds[0] === p.beds[1] ? p.beds[0] : `${p.beds[0]}–${p.beds[1]}`} bed homes in ${p.district}. Demo data.` },
        deliveryQuarter: p.delivery, progressPct: p.progress, depositPct: 10,
        photos: galleryFor(index), coverUrl: galleryFor(index)[0],
        nextUpdateAt: new Date(Date.now() + 14 * 86_400_000),
        units: { create: units },
        paymentSteps: {
          create: [
            { position: 1, label: 'Reservation', pct: 10, due: 'On reservation' },
            { position: 2, label: 'Foundations', pct: 20, due: p.plan[0] },
            { position: 3, label: 'Structure', pct: 30, due: p.plan[1] },
            { position: 4, label: 'Finishing', pct: 30, due: p.plan[2] },
            { position: 5, label: 'Keys', pct: 10, due: p.plan[3] },
          ],
        },
        progressUpdates: { create: [{ pct: p.progress, note: p.slug === 'palm-residences' ? 'floor 4 of 5' : null }] },
      },
    });
  }
  console.log('seeded', projects.length, 'off-plan projects');
}

main().finally(() => prisma.$disconnect());
