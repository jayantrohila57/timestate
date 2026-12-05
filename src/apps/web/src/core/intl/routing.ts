import { defaultLocale, supportedLocales } from "@timestate/feature/intl";
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: [...supportedLocales],
  defaultLocale,
  localePrefix: "always",
});
