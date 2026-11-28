import { getTranslations } from "next-intl/server";
import { ListPageSkeleton } from "@/components/skeletons/Skeletons";

export default async function Loading() {
  const t = await getTranslations("Properties");
  return <ListPageSkeleton label={t("loading")} property />;
}
