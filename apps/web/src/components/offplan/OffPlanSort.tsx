"use client";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { OFFPLAN_SORTS } from "./sorts";


/** "Sort by Delivery date ⌄" (Figma 2.1): applies at once, keeps the city filter. */
export function OffPlanSort({ sort, city }: { sort: string; city: string }) {
  const t = useTranslations("OffPlanList");
  const router = useRouter();
  return (
    <label className="flex items-center gap-3 text-sm text-stone-600">
      {t("sortBy")}
      <select
        value={sort}
        onChange={(e) => {
          const q = new URLSearchParams();
          if (e.target.value !== "delivery") q.set("sort", e.target.value);
          if (city) q.set("city", city);
          router.replace(`/off-plan${q.size ? `?${q}` : ""}` as never, { scroll: false });
        }}
        className="select-chevron h-[46px] rounded-full border border-sand-300 bg-white ps-5 pe-11 text-sm font-semibold text-navy-800 outline-none transition-colors [background-position:right_18px_center] hover:border-navy-800 focus-visible:border-navy-800 rtl:[background-position:left_18px_center]"
      >
        {OFFPLAN_SORTS.map((s) => <option key={s} value={s}>{t(`sorts.${s}`)}</option>)}
      </select>
    </label>
  );
}
