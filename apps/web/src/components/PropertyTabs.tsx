import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** Figma 1.4 / 2.1: the "Ready to move in | Off-plan · new builds" switch next to the page title. */
export async function PropertyTabs({ offplan = false }: { offplan?: boolean }) {
  const t = await getTranslations("Properties");
  return (
    <nav aria-label={t("tabs")} className="seg w-full sm:w-auto">
      <Link href="/properties" aria-current={!offplan ? "page" : undefined} className="seg-item flex-1">{t("ready")}</Link>
      <Link href="/off-plan" aria-current={offplan ? "page" : undefined} className="seg-item flex-1">{t("offplanTab")}</Link>
    </nav>
  );
}
