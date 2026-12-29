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
export const timestateHour12Header = "timestate-hour12";
export const timestateDateStyleHeader = "timestate-date-style";
export const timestateGroupingHeader = "timestate-number-grouping";
export const timestateCurrencyDisplayHeader = "timestate-currency-display";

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

  const setOverride = <K extends Exclude<keyof DisplayPreferences, "locale">>(
    key: K,
    value: unknown,
  ) => {
    const parsed = displayPreferencesSchema.safeParse({ ...draft, [key]: value });
    // Malformed display headers must not fail API operations.
    if (parsed.success) Object.assign(draft, parsed.data);
  };
  const bool = (value: string | undefined) => {
    if (value === "true") return true;
    if (value === "false") return false;
    return undefined;
  };

  if (currency) setOverride("currency", currency);
  if (timeZone) setOverride("timeZone", timeZone);
  setOverride("hour12", bool(headers[timestateHour12Header]));
  setOverride("dateStyle", headers[timestateDateStyleHeader]);
  setOverride("useGrouping", bool(headers[timestateGroupingHeader]));
  setOverride("currencyDisplay", headers[timestateCurrencyDisplayHeader]);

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
  if (preferences.hour12 !== undefined) headers[timestateHour12Header] = String(preferences.hour12);
  if (preferences.dateStyle) headers[timestateDateStyleHeader] = preferences.dateStyle;
  if (preferences.useGrouping !== undefined)
    headers[timestateGroupingHeader] = String(preferences.useGrouping);
  if (preferences.currencyDisplay)
    headers[timestateCurrencyDisplayHeader] = preferences.currencyDisplay;
  return headers;
}
