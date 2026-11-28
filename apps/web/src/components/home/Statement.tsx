import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export async function Statement() {
  const t = await getTranslations("Home");
  return (
    <section className="bg-white px-6 py-24 lg:py-32 text-center">
      <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
      <h2 className="font-display mx-auto mt-6 max-w-[1100px] text-[clamp(38px,5.6vw,78px)] leading-[1.04] tracking-[-0.02em] text-navy-700">
        {t("statement1")}<br />{t("statement2")}
      </h2>
      <p className="font-display relative mx-auto mt-6 inline-block pb-[18px] text-[clamp(38px,5.6vw,78px)] leading-[1.04] tracking-[-0.02em] text-navy-800 after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:rounded-full after:bg-gold-500">
        {t("statement3")}
      </p>
      <p className="mx-auto mt-[34px] max-w-[560px] text-[clamp(18px,1.7vw,24px)] leading-normal text-stone-600">{t("statementBody")}</p>
      <Link href="/services" className="mt-6 inline-flex items-center gap-3 text-[17px] text-navy-800">{t("statementLink")} <Image src="/icons/chevron-right.svg" alt="" width={16} height={16} /></Link>
    </section>
  );
}
