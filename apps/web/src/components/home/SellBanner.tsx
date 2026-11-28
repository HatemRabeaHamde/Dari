import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function SellBanner() {
  const t = await getTranslations("Home.sell");
  return (
    <section className="bg-ivory-50 px-6 pb-[120px] pt-6">
      <div className="relative mx-auto max-w-page overflow-hidden rounded-[28px] bg-navy-800 px-6 py-14 sm:py-[92px] text-center text-white">
        <Image src="/estimate/sell-zellige.svg" alt="" fill className="pointer-events-none object-cover" />
        <div className="relative">
          <h2 className="font-display text-[32px]">{t("title")}</h2>
          <p className="mx-auto mt-5 max-w-[620px] text-base">{t("body")}</p>
          <Link href="/sell" className="mx-auto mt-8 flex h-[52px] w-[193px] items-center justify-center rounded-full bg-white text-[15px] font-semibold text-navy-800">{t("cta")}</Link>
        </div>
      </div>
    </section>
  );
}
