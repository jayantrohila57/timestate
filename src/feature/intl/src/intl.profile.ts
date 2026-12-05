import { formatPresetsForLocale, type IntlFormatPresets } from "./intl.formats.js";
import { defaultLocale, isSupportedLocale, type SupportedLocale } from "./intl.locales.js";
import { getMessages } from "./intl.messages.js";
import type { MessageCatalog } from "./intl.types.js";

/** Regional settings when the user picks a locale (language + formats). */
export type RegionalLocaleProfile = {
  readonly locale: SupportedLocale;
  readonly region: string;
  readonly timeZone: string;
  readonly currency: string;
  readonly formats: IntlFormatPresets;
};

const profiles: Record<SupportedLocale, Omit<RegionalLocaleProfile, "formats">> = {
  "en-IN": {
    locale: "en-IN",
    region: "IN",
    timeZone: "Asia/Kolkata",
    currency: "INR",
  },
  "en-US": {
    locale: "en-US",
    region: "US",
    timeZone: "America/New_York",
    currency: "USD",
  },
  "hi-IN": {
    locale: "hi-IN",
    region: "IN",
    timeZone: "Asia/Kolkata",
    currency: "INR",
  },
  "ur-IN": {
    locale: "ur-IN",
    region: "IN",
    timeZone: "Asia/Kolkata",
    currency: "INR",
  },
};

export function getRegionalLocaleProfile(locale: string): RegionalLocaleProfile {
  const resolved = isSupportedLocale(locale) ? locale : defaultLocale;
  return {
    ...profiles[resolved],
    formats: formatPresetsForLocale(resolved),
  };
}

/**
 * Options to spread into next-intl `getRequestConfig` (messages + regional formatting).
 * Storage/API values stay UTC — format only in the UI ([Time](../../packages/time)).
 */
export type NextIntlRequestPayload = {
  locale: SupportedLocale;
  messages: MessageCatalog;
  timeZone: string;
  formats: IntlFormatPresets;
};

export function buildNextIntlRequestConfig(locale: string): NextIntlRequestPayload {
  const profile = getRegionalLocaleProfile(locale);
  return {
    locale: profile.locale,
    messages: getMessages(profile.locale),
    timeZone: profile.timeZone,
    formats: profile.formats,
  };
}
