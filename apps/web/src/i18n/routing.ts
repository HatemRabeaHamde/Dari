import { defineRouting } from "next-intl/routing";
import { LOCALES } from "@dari/shared";

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: "en",
});
