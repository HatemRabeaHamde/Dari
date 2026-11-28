import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** A dead end that points somewhere: back to listings, home, or a person. */
export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold-700">404</p>
      <h1 className="font-display mt-3 text-[clamp(32px,5vw,52px)] leading-tight text-navy-800">{t("title")}</h1>
      <p className="mt-4 text-lg text-stone-600">{t("body")}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/properties" className="flex h-12 items-center rounded-full bg-navy-800 px-6 font-semibold text-white">{t("homes")}</Link>
        <Link href="/" className="flex h-12 items-center rounded-full border border-sand-300 px-6 font-semibold text-navy-800">{t("home")}</Link>
        <Link href="/contact" className="flex h-12 items-center rounded-full border border-sand-300 px-6 font-semibold text-navy-800">{t("contact")}</Link>
      </div>
    </main>
  );
}
