import { defaultLocale, isSupportedLocale, type SupportedLocale } from "./intl.locales.js";
import type { MessageCatalog } from "./intl.types.js";
import enIN from "./messages/en-IN.json" with { type: "json" };
import enUS from "./messages/en-US.json" with { type: "json" };
import hiIN from "./messages/hi-IN.json" with { type: "json" };
import urIN from "./messages/ur-IN.json" with { type: "json" };

const catalogs: Record<SupportedLocale, MessageCatalog> = {
  "en-IN": enIN,
  "en-US": enUS,
  "ur-IN": urIN,
  "hi-IN": hiIN,
};

export const messageCatalogs = catalogs;

/** Resolve messages for next-intl `messages` config (falls back to default locale). */
export function getMessages(locale: string): MessageCatalog {
  if (isSupportedLocale(locale)) {
    return catalogs[locale];
  }
  return catalogs[defaultLocale];
}
