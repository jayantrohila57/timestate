import {
  defaultLocale,
  isSupportedLocale,
  type SupportedLocale,
  supportedLocales,
} from "../core/intl.locales.js";
import {
  type DisplayPreferences,
  defaultDisplayPreferences,
  displayPreferencesSchema,
} from "../core/intl.preferences.js";

/** Explicit locale from the Timestate web app (matches TanStack `/$locale`). */
export const timestateLocaleHeader = "timestate-locale";

/** Optional display overrides — must not change domain transaction currency on records. */
export const timestateCurrencyHeader = "timestate-currency";
export const timestateTimeZoneHeader = "timestate-timezone";

function normalizeLocaleTag(raw: string): string {
  return raw.trim().replace(/_/g, "-");
}

function matchSupportedLocale(tag: string): SupportedLocale | null {
  const normalized = normalizeLocaleTag(tag);
  if (isSupportedLocale(normalized)) {
    return normalized;
  }
  const language = normalized.split("-")[0]?.toLowerCase();
  if (!language) {
    return null;
  }
  const byLanguage = supportedLocales.find((locale) =>
    locale.toLowerCase().startsWith(`${language}-`),
  );
  return byLanguage ?? null;
}

/** First supported tag from a standard `Accept-Language` value. */
export function pickLocaleFromAcceptLanguage(headerValue: string): SupportedLocale | null {
  for (const part of headerValue.split(",")) {
    const tag = part.split(";")[0]?.trim();
    if (!tag) {
      continue;
    }
    const matched = matchSupportedLocale(tag);
    if (matched) {
      return matched;
    }
  }
  return null;
}

/**
 * Resolve display preferences for an HTTP request. Prefer explicit Timestate headers,
 * then `Accept-Language`, then the product default locale.
 */
export function resolveDisplayPreferencesFromHeaders(
  headers: Readonly<Record<string, string>>,
): DisplayPreferences {
  const explicit = headers[timestateLocaleHeader];
  const fromExplicit = explicit ? matchSupportedLocale(explicit) : null;
  const accept = headers["accept-language"];
  const fromAccept = accept ? pickLocaleFromAcceptLanguage(accept) : null;
  const locale = fromExplicit ?? fromAccept ?? defaultLocale;

  const draft: DisplayPreferences = defaultDisplayPreferences(locale);
  const currency = headers[timestateCurrencyHeader]?.trim().toUpperCase();
  const timeZone = headers[timestateTimeZoneHeader]?.trim();

  if (currency) {
    draft.currency = currency;
  }
  if (timeZone) {
    draft.timeZone = timeZone;
  }

  return displayPreferencesSchema.parse(draft);
}

/** Headers the browser client should send on API calls (oRPC / REST). */
export function buildTimestateRequestHeaders(
  preferences: DisplayPreferences,
): Record<string, string> {
  const headers: Record<string, string> = {
    [timestateLocaleHeader]: preferences.locale,
  };
  if (preferences.currency) {
    headers[timestateCurrencyHeader] = preferences.currency;
  }
  if (preferences.timeZone) {
    headers[timestateTimeZoneHeader] = preferences.timeZone;
  }
  return headers;
}
