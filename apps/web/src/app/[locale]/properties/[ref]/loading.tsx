import { getTranslations } from "next-intl/server";
import { DetailPageSkeleton } from "@/components/skeletons/Skeletons";

export default async function Loading() {
  const t = await getTranslations("Properties");
  return <DetailPageSkeleton label={t("loading")} />;
}
