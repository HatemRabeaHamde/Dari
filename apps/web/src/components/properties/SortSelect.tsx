"use client";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { href, SORTS, type SearchState } from "./filters";

/** Changing the order applies at once; no "apply" button needed. */
export function SortSelect({ state }: { state: SearchState }) {
  const t = useTranslations("Properties");
  const router = useRouter();
  return (
    <label className="flex items-center gap-3 text-sm text-stone-600">
      {t("sort")}
      <select
        value={state.sort ?? "newest"}
        onChange={(e) => router.replace(href(state, { sort: e.target.value === "newest" ? undefined : e.target.value, show: undefined }) as never, { scroll: false })}
        className="select-chevron h-[46px] rounded-full border border-sand-300 bg-white ps-5 pe-11 text-sm font-semibold text-navy-800 outline-none transition-colors [background-position:right_18px_center] hover:border-navy-800 focus-visible:border-navy-800 rtl:[background-position:left_18px_center]"
      >
        {SORTS.map((s) => <option key={s} value={s}>{t(`sorts.${s}`)}</option>)}
      </select>
    </label>
  );
}
