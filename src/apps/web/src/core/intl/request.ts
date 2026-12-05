import { buildNextIntlRequestConfig } from "@timestate/feature/intl";
import { notFound } from "next/navigation";
import { type Formats, hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale =
    requested !== undefined && hasLocale(routing.locales, requested) ? requested : undefined;

  if (locale === undefined) {
    notFound();
  }

  const config = buildNextIntlRequestConfig(locale);

  return {
    locale: config.locale,
    messages: config.messages,
    timeZone: config.timeZone,
    formats: config.formats as Formats,
  };
});
