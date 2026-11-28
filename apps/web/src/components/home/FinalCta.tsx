import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { WhatsAppGlyph } from "@/components/MarketingDesign";

const WA = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP ?? "31202390930"}`;
export async function FinalCta() {
  const t = await getTranslations("Home.final");
  return (
    <section className="relative overflow-hidden bg-navy-800 pb-16 pt-28 text-white sm:pb-[110px] sm:pt-[180px]">
      <Image src="/cta/pattern.svg" alt="" fill className="pointer-events-none object-cover" />
      <Image src="/cta/diamond.svg" alt="" width={32} height={32} className="absolute left-1/2 top-12 -translate-x-1/2" />
      <div className="relative mx-auto grid min-h-[510px] w-[min(960px,92vw)] items-end sm:aspect-[960/970]">
        <Image src="/cta/night-arch.webp" alt="" fill sizes="(max-width: 1044px) 92vw, 960px" className="object-contain object-top" />
        <div className="relative px-4 pb-12 pt-36 text-center sm:px-6 sm:pb-[16%]">
          <h2 className="font-display text-[clamp(36px,6.7vw,94px)] leading-[1.04] tracking-[-0.02em]">{t("title1")}<br />{t("title2")}</h2>
          <p className="mx-auto mt-6 max-w-[560px] text-xl leading-normal text-white/85">{t("body")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link href="/contact" className="flex h-12 w-[176px] items-center justify-center rounded-full bg-white text-[17px] font-medium text-navy-800">{t("contact")}</Link>
            <a href={WA} target="_blank" rel="noreferrer" className="flex h-12 w-[200px] items-center justify-center gap-2 rounded-3xl bg-whatsapp text-[15px] font-semibold text-white transition-colors hover:bg-whatsapp-hover"><WhatsAppGlyph size={18} /> {t("wa")}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
