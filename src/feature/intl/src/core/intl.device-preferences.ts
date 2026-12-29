import type { SupportedLocale } from "./intl.locales.js";
import type { DisplayPreferences } from "./intl.preferences.js";

import { defaultLocale, isSupportedLocale } from "./intl.locales.js";
import { defaultDisplayPreferences, displayPreferencesSchema } from "./intl.preferences.js";
import { getRegionalLocaleProfile } from "./intl.profile.js";

const key = "timestate.display-preferences.v1";
const changeEvent = "timestate:display-preferences";

// Non-sensitive, device-local display settings. Financial records retain their actual currency.
export type DisplayPreferenceOverrides = Omit<DisplayPreferences, "locale">;
let memory = "";

export function getDevicePreferencesSnapshot(): string {
  try {
    return typeof window === "undefined" ? "" : (window.localStorage.getItem(key) ?? memory);
  } catch {
    return memory;
  }
}

export function parseDeviceDisplayPreferences(
  locale: SupportedLocale,
  snapshot = getDevicePreferencesSnapshot(),
): DisplayPreferences {
  try {
    const data = JSON.parse(snapshot);
    return displayPreferencesSchema.parse({ ...data, locale });
  } catch {
    return defaultDisplayPreferences(locale);
  }
}

export function getPreferredDeviceLocale(): SupportedLocale {
  try {
    const stored = JSON.parse(getDevicePreferencesSnapshot())?.locale;
    return isSupportedLocale(stored) ? stored : defaultLocale;
  } catch {
    return defaultLocale;
  }
}

export function saveDeviceDisplayPreferences(
  locale: SupportedLocale,
  patch: Partial<DisplayPreferenceOverrides> = {},
) {
  if (typeof window === "undefined") return;
  const next = displayPreferencesSchema.parse({
    ...parseDeviceDisplayPreferences(locale),
    ...patch,
    locale,
  });
  const cleaned = JSON.stringify(next);
  if (cleaned === getDevicePreferencesSnapshot()) return;
  memory = cleaned;
  try {
    window.localStorage.setItem(key, cleaned);
  } catch {
    // Runtime changes still work when browser persistence is unavailable.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function subscribeDeviceDisplayPreferences(listener: () => void) {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) {
      memory = event.newValue ?? "";
      listener();
    }
  };
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function deviceDateTimeFormatter(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions = {},
) {
  const resolved = locale && isSupportedLocale(locale) ? locale : defaultLocale;
  const prefs = parseDeviceDisplayPreferences(resolved);
  const profile = getRegionalLocaleProfile(resolved);
  const dateStyle = options.dateStyle && prefs.dateStyle ? prefs.dateStyle : options.dateStyle;
  const hour = options.hour !== undefined || options.timeStyle !== undefined;
  return new Intl.DateTimeFormat(resolved, {
    ...options,
    ...(dateStyle ? { dateStyle } : {}),
    timeZone: options.timeZone ?? prefs.timeZone ?? profile.timeZone,
    ...(hour && prefs.hour12 !== undefined ? { hour12: prefs.hour12 } : {}),
  });
}

export function deviceNumberFormatter(
  locale: string | undefined,
  options: Intl.NumberFormatOptions = {},
) {
  const resolved = locale && isSupportedLocale(locale) ? locale : defaultLocale;
  const prefs = parseDeviceDisplayPreferences(resolved);
  const profile = getRegionalLocaleProfile(resolved);
  return new Intl.NumberFormat(resolved, {
    ...options,
    ...(prefs.useGrouping !== undefined ? { useGrouping: prefs.useGrouping } : {}),
    ...(options.style === "currency"
      ? {
          // Never replace an explicit amount's own ISO currency; no conversion is implied.
          currency: options.currency ?? prefs.currency ?? profile.currency,
          ...(prefs.currencyDisplay ? { currencyDisplay: prefs.currencyDisplay } : {}),
        }
      : {}),
  });
}
