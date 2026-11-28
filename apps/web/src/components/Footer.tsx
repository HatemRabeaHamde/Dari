import Image from "next/image";
import { contactEmail } from "@/lib/site";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { NotifyForm } from "./NotifyForm";
import "./Footer.css";

const WA = `https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP ?? "31202390930"}`;

export async function Footer() {
  const t = await getTranslations("Footer");
  const head = "text-xs font-semibold uppercase tracking-[2.16px] site-footer-heading";
  const cols: [string, [string, string][]][] = [
    [t("buy"), [[t("homes"), "/properties"], [t("riads"), "/properties?type=riad"], [t("villas"), "/properties?type=villa"], [t("offplan"), "/off-plan"], [t("seaview"), "/properties"]]],
    [t("services"), [[t("architect"), "/services"], [t("contractor"), "/services"], [t("finishing"), "/services"], [t("notary"), "/services"], [t("quotes"), "/services"]]],
    [t("sellCol"), [[t("sell"), "/sell"], [t("howSelling"), "/sell"]]],
    ["DARI", [[t("about"), "/about"], [t("questions"), "/services"], [t("contact"), "/contact"], [t("careers"), "/partners/apply"]]],
  ];
  return (
    <footer className="site-footer relative">
      <div aria-hidden="true" className="site-footer-arch relative" />
      <div className="relative mx-auto grid max-w-page gap-12 px-6 pb-12 pt-14 lg:grid-cols-[403px_1fr]">
        <div className="min-w-0">
          <Image src="/icons/logo-navy.png" alt="Dari" width={183} height={120} className="site-footer-light-logo h-[120px] w-[183px] object-contain object-start" />
          <Image src="/home/logo-light.png" alt="Dari" width={183} height={120} className="site-footer-dark-logo h-[120px] w-[183px] object-contain object-start" />
          <p className="font-display mt-[19px] text-[22px] leading-tight">{t("tagline1")}<br />{t("tagline2")}</p>
          <p className="mt-[22px] text-sm leading-[1.7] site-footer-muted">WhatsApp  +31 20 239 0930<br />{contactEmail}<br />{t("offices")}</p>
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {cols.map(([title, items]) => (
              <div key={title}>
                <p className={head}>{title}</p>
                <ul className="mt-[22px] space-y-4 text-[15px]">{items.map(([label, href]) => <li key={label}><Link href={href as never}>{label}</Link></li>)}</ul>
              </div>
            ))}
          </div>
          <a href={WA} target="_blank" rel="noreferrer" className="font-display mt-[26px] block text-lg">{t("newHomes")}</a>
          <NotifyForm />
        </div>
      </div>
      <div className="relative mx-auto max-w-page px-6 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t site-footer-divider pt-5 text-[13px] site-footer-muted">
          <p>© 2026 Dari   ·   {t("privacy")}   ·   {t("terms")}   ·   {t("cookies")}</p>
          <p className="font-semibold tracking-[0.78px] text-current">EN   FR   NL   DE   AR   ·   EUR</p>
        </div>
        <p className="mt-4 text-xs site-footer-muted">{t("disclaimer")}</p>
      </div>
    </footer>
  );
}
