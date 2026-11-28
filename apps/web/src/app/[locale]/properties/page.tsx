import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { api, orFallback, tr } from "@/lib/api";
import { Breadcrumbs } from "@/components/MarketingDesign";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyTabs } from "@/components/PropertyTabs";
import { AlertForm } from "@/components/properties/AlertForm";
import { MapSplit } from "@/components/properties/MapSplit";
import { FilterSelect } from "@/components/properties/FilterSelect";
import { PriceRange } from "@/components/properties/PriceRange";
import { SortSelect } from "@/components/properties/SortSelect";
import { apiQuery, href, PAGE_STEP, pick, PRICE_RANGES, rangeLabel, TYPES, type SearchState } from "@/components/properties/filters";

export const metadata = { title: "Properties in Morocco · Dari" };

/** Figma 1.4 "Properties · Ready to move in" (grid) and 1.4b "map view". Every filter lives in the URL. */
export default async function PropertiesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const state = pick(await searchParams);
  const isMap = state.view === "map";
  const shown = Math.min(Math.max(Number(state.show) || PAGE_STEP, PAGE_STEP), 96);

  const [t, nav, data, cities] = await Promise.all([
    getTranslations("Properties"),
    getTranslations("Nav"),
    api.properties(apiQuery(isMap ? state : { ...state, bbox: undefined }, isMap ? 100 : shown)),
    orFallback(api.cities(), null),
  ]);
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const city = cities?.find((c) => c.slug === state.city);
  const upTo = (price: string) => t("upTo", { price });
  const priceText = {
    label: t("price"), any: t("anyPrice"), min: t("priceMin"), max: t("priceMax"), noMin: t("noMin"), noMax: t("noMax"),
    reset: t("reset"), done: t("done"), mad: t("madRange", { range: "{range}" }), upTo: t("upTo", { price: "{price}" }),
  };
  const cityName = city ? tr(city.name, locale) : t("allMorocco");

  // Chips for the filters in use, each with its own ×.
  const chips: { key: keyof SearchState; label: string }[] = [
    ...(city ? [{ key: "city" as const, label: cityName }] : []),
    ...(state.type ? [{ key: "type" as const, label: t(`typesPlural.${state.type}`) }] : []),
    ...(state.price ? [{ key: "price" as const, label: rangeLabel(state.price, t("any"), upTo) }] : []),
    ...(state.beds ? [{ key: "beds" as const, label: t("bedsChip", { n: state.beds }) }] : []),
  ];

  const rule = <span aria-hidden="true" className="hidden h-8 w-px shrink-0 bg-sand-300 md:block" />;

  return (
    <main className="mx-auto max-w-page px-4 pb-24 pt-6 sm:px-6">
      <div className="flex items-center gap-3">
        <Link href="/" transitionTypes={["nav-back"]} aria-label={nav("home")} className="grid size-[34px] shrink-0 place-items-center rounded-full border border-sand-300 bg-white font-semibold text-navy-800 rtl:rotate-180">←</Link>
        <Breadcrumbs items={[{ label: nav("home"), href: "/" }, { label: nav("properties"), href: "/properties" }, { label: t("ready") }]} />
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h1 className="font-display text-[clamp(36px,4.2vw,56px)] leading-[1.05] tracking-[-0.02em] text-navy-800">{t("title")}</h1>
          <p className="mt-3 text-[17px] text-stone-600">{t("intro")}</p>
        </div>
        <PropertyTabs />
      </div>

      {/* Filter bar: a plain GET form (each field posts a hidden input), so every search is a shareable URL. */}
      <form key={`${state.city}|${state.type}|${state.price}|${state.beds}`} action={`/${locale}/properties`} className="relative z-30 mt-8 grid grid-cols-2 gap-1 rounded-[30px] bg-white p-1.5 shadow-[0_10px_30px_rgba(5,23,46,0.08)] md:flex md:items-center md:rounded-full">
        {isMap && <input type="hidden" name="view" value="map" />}
        {state.sort && <input type="hidden" name="sort" value={state.sort} />}
        <FilterSelect name="city" label={t("location")} defaultValue={state.city ?? ""}
          options={[{ value: "", label: t("allMorocco") }, ...(cities ?? []).map((c) => ({ value: c.slug, label: tr(c.name, locale) }))]} />
        {rule}
        <FilterSelect name="type" label={t("type")} defaultValue={state.type ?? ""}
          options={[{ value: "", label: t("anyType") }, ...TYPES.map((x) => ({ value: x, label: t(`typesPlural.${x}`) }))]} />
        {rule}
        <PriceRange defaultValue={state.price ?? ""} text={priceText}
          presets={PRICE_RANGES.map((r) => ({ value: r, label: rangeLabel(r, t("any"), upTo) }))} />
        {rule}
        <FilterSelect name="beds" label={t("beds")} defaultValue={state.beds ?? ""} layout="pills"
          options={[{ value: "", label: t("any") }, ...[1, 2, 3, 4, 5].map((x) => ({ value: String(x), label: `${x}+` }))]} />
        <button className="col-span-2 flex h-[52px] shrink-0 items-center justify-center gap-2.5 rounded-full bg-navy-800 px-7 text-[15px] font-semibold text-white transition-colors hover:bg-navy-900 md:ms-1">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          {t("search")}
        </button>
      </form>

      {chips.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {chips.map(({ key, label: chip }) => (
            <Link key={key} href={href(state, { [key]: undefined, show: undefined, ...(key === "city" && { bbox: undefined }) }) as never} scroll={false}
              className="flex h-9 items-center gap-2 rounded-full bg-ivory-100 px-[18px] text-[13px] font-medium text-navy-800 hover:bg-ivory-200" aria-label={t("removeFilter", { filter: chip })}>
              {chip} <span aria-hidden="true">×</span>
            </Link>
          ))}
          <Link href={href({ view: state.view }) as never} scroll={false} className="ms-2 text-[13px] font-semibold text-gold-700">{t("clearAll")}</Link>
        </div>
      )}

      <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-[22px] text-navy-800">{t("count", { count: total })}</span>
          <span className="text-[15px] text-stone-600">{t("inPlace", { place: cityName })}</span>
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <SortSelect state={state} />
          <nav aria-label={t("viewMode")} className="seg">
            <Link href={href(state, { view: undefined, bbox: undefined }) as never} scroll={false} aria-current={!isMap ? "page" : undefined}
              className="seg-item">{t("grid")}</Link>
            <Link href={href(state, { view: "map", show: undefined }) as never} scroll={false} aria-current={isMap ? "page" : undefined}
              className="seg-item">{t("map")}</Link>
          </nav>
        </div>
      </div>

      {isMap ? (
        <MapSplit items={items} state={state} cityName={cityName} />
      ) : items.length ? (
        <>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.flatMap((p, i) => {
              const card = <PropertyCard key={p.id} p={p} locale={locale} />;
              // The "build it" card sits fifth, like the design: a way out when nothing fits.
              return i === 4 ? [<BuildCard key="build" />, card] : [card];
            })}
            {items.length <= 4 && <BuildCard />}
          </div>

          <div className="mx-auto mt-12 flex max-w-xs flex-col items-center gap-4 text-center">
            <p className="text-sm text-stone-600">{t("showing", { shown: items.length, total })}</p>
            <div className="h-1 w-full overflow-hidden rounded-full bg-sand-300" aria-hidden="true">
              <div className="h-full rounded-full bg-navy-800" style={{ width: `${Math.round((items.length / Math.max(total, 1)) * 100)}%` }} />
            </div>
            {items.length < total && (
              <Link href={href(state, { show: String(shown + PAGE_STEP) }) as never} scroll={false} className="flex h-[52px] items-center rounded-full border border-navy-800 px-8 font-semibold text-navy-800 hover:bg-white">
                {t("loadMore")}
              </Link>
            )}
          </div>
        </>
      ) : (
        <div className="mt-10 rounded-[24px] border border-dashed border-sand-300 p-10 text-center">
          <p className="text-lg text-navy-800">{t("empty")}</p>
          <Link href={href({}) as never} className="mt-4 inline-block font-semibold text-gold-700">{t("clearAll")}</Link>
        </div>
      )}

      <AlertForm title={t("alertTitle", { place: cityName })} filters={{ city: state.city ?? "", type: state.type ?? "", price: state.price ?? "", beds: state.beds ?? "" }} />
    </main>
  );
}

async function BuildCard() {
  const t = await getTranslations("Properties");
  return (
    <div className="relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[24px] bg-navy-800 p-7 text-white">
      <div className="absolute inset-0 bg-[url('/services/door-build.jpg')] bg-cover bg-center opacity-30" aria-hidden="true" />
      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-[1.68px] text-gold-300">{t("buildEyebrow")}</p>
        <h2 className="font-display mt-3 text-[34px] leading-tight">{t("buildTitle")}</h2>
        <p className="mt-3 text-sm text-white/80">{t("buildBody")}</p>
        <Link href="/services" className="mt-6 inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold text-navy-800">{t("buildCta")}</Link>
      </div>
    </div>
  );
}
