import { getTranslations } from "next-intl/server";
import { eur, tr, type City, type Property } from "@/lib/api";
import { FeaturedBar } from "./FeaturedBar";
import { HeroBudgetRange } from "./HeroBudgetRange";
import { HeroSearchField } from "./HeroSearchField";

export async function Hero({ cities, featured, locale }: { cities: City[]; featured: Property[]; locale: string }) {
  const [t, tp] = await Promise.all([getTranslations("Home"), getTranslations("Properties")]);
  const any = { value: "", label: tp("any") };

  return (
    <FeaturedBar
      labels={{ nowShowing: t("nowShowing"), view: t("viewHome"), pause: t("pauseSlides"), play: t("playSlides") }}
      items={featured.slice(0, 4).map((p) => ({ ref: p.ref, title: tr(p.title, locale), city: tr(p.city.name, locale), priceEur: p.priceEur, photo: p.media[0]?.url }))}
    >
      <div className="relative mx-auto flex w-full max-w-page flex-1 flex-col items-center justify-center px-4 pb-8 pt-[clamp(7rem,17svh,12rem)] text-center sm:px-6 sm:pb-12">
        <h1 className="max-w-[900px] text-[clamp(40px,5.1vw,72px)] leading-[1.02] tracking-[-0.02em] [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]">
          <span className="font-display block">{t("heroLine1")}</span>
          <span className="font-display block">{t("heroLine2")}</span>
        </h1>
        <p className="mt-6 max-w-[760px] text-lg text-white/85 [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] md:text-xl">{t("heroSub")}</p>

        {/* Figma 551:52: one glass pill, plain fields split by hairlines, a white Search pill. */}
        <form action={`/${locale}/properties`} className="relative z-20 mt-[68px] grid w-full max-w-[1034px] grid-cols-2 gap-1 rounded-[32px] border border-white/35 bg-white/16 p-2.5 text-start shadow-[0_16px_20px_rgba(0,0,0,0.18)] backdrop-blur-[16px] lg:flex lg:items-center lg:gap-0 lg:rounded-[48px] lg:py-5 lg:pe-6 lg:ps-2">
          <HeroSearchField name="city" label={t("city")} initialValue={cities.some((city) => city.slug === "marrakech") ? "marrakech" : ""}
            options={[any, ...cities.map((city) => ({ value: city.slug, label: tr(city.name, locale) }))]} />
          <span aria-hidden="true" className="hidden h-10 w-px shrink-0 bg-white/25 lg:block" />
          <HeroSearchField name="type" label={t("type")}
            options={[{ value: "", label: t("anyType") }, ...["apartment", "villa", "riad", "house", "land"].map((type) => ({ value: type, label: tp(`types.${type}`) }))]} />
          <span aria-hidden="true" className="hidden h-10 w-px shrink-0 bg-white/25 lg:block" />
          <HeroSearchField name="beds" label={t("bedrooms")} initialValue="2"
            options={[any, ...[1, 2, 3, 4, 5].map((beds) => ({ value: String(beds), label: `${beds}+` }))]} />
          <span aria-hidden="true" className="hidden h-10 w-px shrink-0 bg-white/25 lg:block" />
          <HeroBudgetRange label={t("budget")} minimumLabel={tp("minPrice")} maximumLabel={tp("maxPrice")} any={tp("any")} locale={locale} />
          <button type="submit" className="col-span-2 mt-1 h-14 w-full shrink-0 cursor-pointer rounded-full bg-white px-6 text-base font-semibold text-navy-800 transition-colors hover:bg-ivory-100 active:bg-gold-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 lg:ms-auto lg:mt-0 lg:w-[170px]">{tp("search")}</button>
        </form>
      </div>

    </FeaturedBar>
  );
}
