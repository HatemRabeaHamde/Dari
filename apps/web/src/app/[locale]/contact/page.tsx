import Image from "next/image";
import { contactEmail } from "@/lib/site";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ContactForm } from "./ContactForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Contact" });
  return { title: `${t("label")} · Dari` };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Contact");
  const phone = process.env.NEXT_PUBLIC_WHATSAPP ?? "31202390930";
  const email = contactEmail;
  const whatsapp = `https://wa.me/${phone.replace(/\D/g, "")}`;
  await connection();
  const calBookingUrl = process.env.CAL_BOOKING_URL;
  const channels = [
    { key: "whatsapp", value: `+${phone.replace(/\D/g, "")}`, href: whatsapp },
    { key: "email", value: email, href: `mailto:${email}` },
    { key: "video", value: t("callLength"), href: calBookingUrl || `${whatsapp}?text=${encodeURIComponent(t("callMessage"))}` },
  ] as const;

  return (
    <main className="mx-auto max-w-page px-6 pb-24 pt-6 text-navy-800">
      <nav aria-label={t("breadcrumb")} className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
        <Link href="/" className="hover:underline">{t("home")}</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{t("label")}</span>
      </nav>
      <div className="mt-6 text-center">
        <Image src="/icons/mark-halo.svg" alt="" width={112} height={43} className="mx-auto" />
        <p className="mt-2 text-xs font-semibold uppercase tracking-[.18em] text-gold-700">{t("label")}</p>
        <h1 className="mt-2 font-display text-[48px] leading-tight sm:text-[76px]">{t("title")}</h1>
        <p className="mx-auto mt-3 max-w-[760px] text-lg text-stone-600">{t("intro")}</p>
      </div>
      <ul className="mt-12 grid gap-5 lg:grid-cols-3">
        {channels.map(({ key, value, href }) => (
          <li key={key} className={`flex flex-col rounded-card-lg border bg-white px-8 pb-8 pt-14 ${key === "whatsapp" ? "border-gold-500" : "border-sand-300"}`}>
            <h2 className="font-display text-[26px]">{t(`${key}.title`)}</h2>
            <p className="mt-2 font-semibold"><bdi>{value}</bdi></p>
            <p className="mb-8 mt-1 text-sm text-stone-600">{t(`${key}.description`)}</p>
            <a href={href} className={`mt-auto flex min-h-[50px] items-center justify-center rounded-full border px-4 text-center text-[15px] font-semibold ${key === "whatsapp" ? "border-navy-800 bg-navy-800 text-white" : "border-sand-300"}`}>
              {t(`${key}.action`)}
            </a>
          </li>
        ))}
      </ul>
      <div className="mt-20 grid items-start gap-10 lg:grid-cols-[7fr_4fr] lg:gap-[60px]">
        <ContactForm />
        <section>
          <h2 className="font-display text-[30px]">{t("locations")}</h2>
          {(["morocco", "europe"] as const).map((place) => (
            <div key={place} className="mt-6 rounded-[22px] bg-ivory-100 px-7 py-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">{t(`offices.${place}.region`)}</p>
              <h3 className="mt-2 font-display text-[22px]">{t(`offices.${place}.title`)}</h3>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
