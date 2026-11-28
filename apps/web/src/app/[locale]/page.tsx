import { connection } from "next/server";
import { setRequestLocale } from "next-intl/server";
import { api, orFallback } from "@/lib/api";
import { Hero } from "@/components/home/Hero";
import { TrustBar } from "@/components/home/TrustBar";
import { LatestListings } from "@/components/home/LatestListings";
import { ServiceDoors } from "@/components/home/ServiceDoors";
import { BrowseByType } from "@/components/home/BrowseByType";
import { Calculator } from "@/components/home/Calculator";
import { Statement } from "@/components/home/Statement";
import { SellBanner } from "@/components/home/SellBanner";
import { ArchTop } from "@/components/home/ArchTop";
import { FinalCta } from "@/components/home/FinalCta";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connection();

  const [latest, hero, cities, typeSummary] = await Promise.all([
    orFallback(api.featuredProperties("featured"), null),
    orFallback(api.featuredProperties("hero"), null),
    orFallback(api.cities(), null),
    orFallback(api.propertyTypeSummary(), null),
  ]);

  return (
    <main data-footer-tone="navy">
      <Hero cities={cities ?? []} featured={hero?.items ?? []} locale={locale} />
      <TrustBar />
      <LatestListings items={latest?.items ?? []} total={latest?.total ?? 0} locale={locale} />
      <div className="home-section-reveal relative">
        <ArchTop />
        <ServiceDoors />
      </div>
      <BrowseByType summary={typeSummary} />
      <div className="home-section-reveal relative">
        <ArchTop />
        <Calculator />
      </div>
      <Statement />
      <SellBanner />
      <div className="home-section-reveal relative">
        <ArchTop />
        <FinalCta />
      </div>
    </main>
  );
}
