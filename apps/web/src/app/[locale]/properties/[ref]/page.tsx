import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api, eur, orFallback, tr, type Property } from "@/lib/api";
import { Breadcrumbs, waLink, WhatsAppGlyph } from "@/components/MarketingDesign";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyMap } from "@/components/properties/PropertyMap";
import { AlertForm } from "@/components/properties/AlertForm";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { BookViewingButton } from "@/components/property/BookViewing";
import { ReadMore } from "@/components/property/ReadMore";
import { SaveShare } from "@/components/property/SaveShare";
import { Money, PriceNote } from "@/components/Money";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; ref: string }> }) {
  const { locale, ref } = await params;
  const p = await api.property(ref);
  if (!p) return {};
  const cover = p.media.find((m) => m.kind !== "video");
  return {
    title: `${tr(p.title, locale)} · ${eur(p.priceEur)} · Dari`,
    description: tr(p.description, locale).slice(0, 160),
    openGraph: cover ? { images: [cover.url] } : undefined,
  };
}

/** "Private" / "Shared" from the listing's features, or nothing when it has no pool. */
function poolOf(p: Property) {
  const f = p.features.find((x) => /pool/i.test(x));
  if (!f) return null;
  return /shared|communal/i.test(f) ? "shared" : "private";
}

function listedDays(createdAt: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 86_400_000));
}

/** Figma 1.5 "Property". */
export default async function PropertyPage({ params }: { params: Promise<{ locale: string; ref: string }> }) {
  const { locale, ref } = await params;
  setRequestLocale(locale);
  const [p, t, nav, props] = await Promise.all([api.property(ref), getTranslations("Property"), getTranslations("Nav"), getTranslations("Properties")]);
  if (!p) notFound();

  // Homes like this one (the API ranks by kind, budget, place, size); other homes fill the rest, so the page never ends on a dead end.
  const { similar, others } = await orFallback(api.similarProperties(p.ref, 3), { similar: [], others: [] });
  const title = tr(p.title, locale);
  const city = tr(p.city.name, locale);
  const place = p.district ? `${p.district}, ${city}` : city;
  const pool = poolOf(p);
  const days = listedDays(p.createdAt);

  const facts = [
    [t("bedrooms"), p.beds],
    [t("bathrooms"), p.baths],
    [t("living"), p.areaM2 && `${p.areaM2} m²`],
    [t("plot"), p.plotM2 && `${p.plotM2.toLocaleString("en-IE")} m²`],
    [t("pool"), pool && t(`poolKind.${pool}`)],
    [t("built"), p.builtYear],
  ].filter(([, v]) => v) as [string, string | number][];

  const eyebrow = "text-xs font-semibold uppercase tracking-[1.68px] text-gold-700";
  const h2 = "font-display text-[28px] text-navy-800";
  const wa = waLink(`Hello Dari, I'm interested in ${title} (${p.ref}).`);
  const booking = {
    ref: p.ref, title, photo: p.media.find((m) => m.kind !== "video")?.url ?? null,
    summary: [p.beds && t("bedsShort", { n: p.beds }), p.areaM2 && `${p.areaM2} m²`, eur(p.priceEur)].filter(Boolean).map((part) => `\u2068${part}\u2069`).join(" · "), // each part isolated, so RTL keeps the order
  };

  return (
    <main className="pb-32 lg:pb-0">
      <div className="mx-auto max-w-page px-4 pt-6 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/properties" transitionTypes={["nav-back"]} aria-label={t("back")} className="grid size-[34px] shrink-0 place-items-center rounded-full border border-sand-300 bg-white font-semibold text-navy-800 rtl:rotate-180">←</Link>
          <Breadcrumbs items={[{ label: nav("home"), href: "/" }, { label: nav("properties"), href: "/properties" }, { label: city, href: `/properties?city=${p.city.slug}` }, { label: title }]} />
        </div>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(32px,4vw,52px)] leading-[1.08] tracking-[-0.02em] text-navy-800">{title}</h1>
            <p className="mt-2 text-[15px] text-stone-600">
              {[city, p.district].filter(Boolean).join(" · ")}
              <span className="mx-2 text-sand-300">|</span>
              {t("ref")} {p.ref} · {days === 0 ? t("listedToday") : t("listedDays", { n: days })}
            </p>
          </div>
          <SaveShare refCode={p.ref} title={title} />
        </div>

        <PropertyGallery media={p.media} title={title} viewName={`photo-${p.ref}`} />

        <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_384px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <p className="font-display text-[clamp(38px,4vw,52px)] leading-none text-navy-800"><Money eur={p.priceEur} /></p>
              <span className="rounded-full border border-gold-500 px-4 py-1.5 text-xs font-semibold text-gold-700">{t("feesUpfront")}</span>
            </div>
            <p className="mt-3 text-sm text-stone-600"><PriceNote eur={p.priceEur} indicative={t("indicative")} setIn={t("priceSetIn")} /></p>

            {facts.length > 0 && (
              <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {facts.map(([k, v]) => (
                  <div key={k} className="rounded-[16px] border border-sand-300 bg-white px-5 py-4">
                    <dt className={`${eyebrow} text-[11px]`}>{k}</dt>
                    <dd className="font-display mt-1.5 text-2xl text-navy-800">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <section className="mt-12">
              <h2 className={h2}>{t("about")}</h2>
              <ReadMore text={tr(p.description, locale)} />
            </section>

            {p.features.length > 0 && (
              <section className="mt-12">
                <h2 className={h2}>{t("features")}</h2>
                <ul className="mt-5 flex flex-wrap gap-2.5">
                  {p.features.map((f) => <li key={f} className="flex h-10 items-center rounded-full border border-sand-300 bg-white px-4 text-[15px] text-navy-800">✓&nbsp; {f}</li>)}
                </ul>
              </section>
            )}

            <section className="mt-12 rounded-[24px] bg-ivory-100 p-7 sm:p-8">
              <h2 className={`${h2} flex items-center gap-4`}><Image src="/icons/diamond-gold.svg" alt="" width={34} height={34} /> {t("checked")}</h2>
              <ul className="mt-6 grid gap-5 sm:grid-cols-3">
                {(["visited", "title", "price"] as const).map((k) => (
                  <li key={k} className="flex gap-3">
                    <span aria-hidden="true" className="text-gold-500">✓</span>
                    <div>
                      <p className="font-semibold text-navy-800">{t(`check.${k}`)}</p>
                      <p className="mt-1 text-sm text-stone-600">{t(`check.${k}Body`)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-12">
              <h2 className={h2}>{t("location")}</h2>
              {p.lat !== null && p.lng !== null ? (
                <PropertyMap lat={p.lat} lng={p.lng} place={place} note={p.locationNote ? tr(p.locationNote, locale) : undefined} label={t("areaLabel", { area: place })} />
              ) : (
                <p className="mt-3 font-semibold text-navy-800">{place}</p>
              )}
              <p className="mt-3 text-sm text-stone-600">{t("approximate")}</p>
            </section>

            <section className="mt-12">
              <h2 className={h2}>{t("costs")}</h2>
              <div className="mt-5 rounded-[24px] border border-sand-300 bg-white px-7 py-2">
                <dl className="divide-y divide-sand-300">
                  <div className="flex justify-between gap-4 py-5"><dt className="text-navy-800">{t("cost.price")}</dt><dd className="font-semibold text-navy-800"><Money eur={p.priceEur} /></dd></div>
                  {(["registration", "notary", "fee"] as const).map((k) => (
                    <div key={k} className="flex justify-between gap-4 py-5"><dt className="text-navy-800">{t(`cost.${k}`)}</dt><dd className="text-end text-stone-600">{t("shownBefore")}</dd></div>
                  ))}
                </dl>
                <p className="font-display pb-6 pt-2 text-lg italic font-normal text-gold-700">{t("onePrice")}</p>
              </div>
            </section>
          </div>

          {/* Advisor card: follows the visitor while they read (desktop). */}
          <aside className="hidden lg:sticky lg:top-[104px] lg:block lg:self-start">
            <div className="rounded-[28px] border border-sand-300 bg-white p-8 shadow-[0_20px_50px_rgba(6,34,68,0.10)]">
              <p className={eyebrow}>{t("yourContact")}</p>
              <div className="mt-5 flex items-center gap-4">
                <span className="grid size-16 shrink-0 place-items-center rounded-full border border-gold-500 bg-ivory-50"><Image src="/icons/diamond-gold.svg" alt="" width={30} height={30} /></span>
                <div>
                  <p className="font-display text-[22px] text-navy-800">{t("advisor")}</p>
                  <p className="text-sm text-stone-600">EN · FR · NL · DE · AR · Darija</p>
                </div>
              </div>
              <p className="mt-2 flex items-center gap-2 text-[15px] text-stone-600"><span aria-hidden="true" className="size-2 rounded-full bg-whatsapp" /> {t("replies")}</p>
              {/* Order: the strongest step first (see it), then the quickest (WhatsApp), then a message. */}
              <div className="mt-6 grid gap-3">
                <BookViewingButton home={booking} className="flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-navy-800 text-[17px] font-semibold text-white transition-colors hover:bg-navy-900">
                  <svg aria-hidden="true" viewBox="0 0 12 14" width="12" height="14" fill="currentColor" className="rtl:-scale-x-100"><path d="M0 0v14l12-7z" /></svg>
                  {t("bookViewing")}
                </BookViewingButton>
                <a href={wa} target="_blank" rel="noreferrer" className="flex h-14 items-center justify-center gap-2.5 rounded-full bg-whatsapp text-[17px] font-semibold text-white transition-colors hover:bg-whatsapp-hover">
                  <WhatsAppGlyph size={22} /> {t("whatsapp")}
                </a>
                <Link href={`/contact?ref=${p.ref}`} className="flex h-14 items-center justify-center rounded-full border border-sand-300 bg-white text-[17px] font-semibold text-navy-800 transition-colors hover:border-navy-800">{t("contact")}</Link>
              </div>
            </div>
            <div className="mt-5 rounded-[28px] bg-ivory-100 px-8 py-7">
              <p className="text-[15px] leading-relaxed text-navy-800">{t("buildToo")}</p>
              <Link href="/services" className="mt-3 inline-block font-semibold text-gold-700">{t("seeServices")} <span className="inline-block rtl:rotate-180">→</span></Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Phones: the advisor card is hidden, so the two main actions stay pinned to the bottom. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-sand-300 bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="flex flex-1"><BookViewingButton home={booking} className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 text-sm font-semibold text-white">▶ {t("bookViewing")}</BookViewingButton></div>
        <a href={wa} target="_blank" rel="noreferrer" aria-label={t("whatsapp")} className="flex h-12 items-center justify-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-semibold text-white"><WhatsAppGlyph size={18} /> {t("whatsappShort")}</a>
      </div>

      {/* Closing band: more homes, then a WhatsApp alert, so the page ends on a next step and not on the footer. */}
      <section className="mt-24 bg-ivory-100 pb-28 pt-16">
        <div className="mx-auto max-w-page px-4 sm:px-6">
          {[
            { key: "similar", items: similar, title: t("likeThis"), href: `/properties?type=${p.type}` },
            { key: "others", items: others, title: similar.length ? t("mayAlsoLike") : t("noSimilar"), href: "/properties" },
          ]
            .filter((g) => g.items.length > 0)
            .map((g, i) => (
              <div key={g.key} className={i ? "mt-14" : ""}>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    {i === 0 && <p className={eyebrow}>{t("keepLooking")}</p>}
                    <h2 className="font-display mt-2 text-[clamp(26px,3vw,40px)] leading-tight text-navy-800">{g.title}</h2>
                  </div>
                  <Link href={g.href} transitionTypes={["nav-back"]} className="text-sm font-semibold text-gold-700">{t("seeAll")} →</Link>
                </div>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((o) => <PropertyCard key={o.id} p={o} locale={locale} />)}
                </div>
              </div>
            ))}
          <AlertForm className={`${similar.length + others.length ? "mt-12" : ""} bg-white shadow-[0_20px_50px_rgba(6,34,68,0.06)]`} title={props("alertTitle", { place: city })} filters={{ city: p.city.slug, type: p.type, from: p.ref }} />
        </div>
      </section>
    </main>
  );
}
