import { describe, expect, it } from "vitest";

import {
  pickLocaleFromAcceptLanguage,
  resolveDisplayPreferencesFromHeaders,
  timestateCurrencyHeader,
  timestateLocaleHeader,
  timestateTimeZoneHeader,
} from "./intl.headers.js";

describe("resolveDisplayPreferencesFromHeaders", () => {
  it("prefers timestate-locale over accept-language", () => {
    const prefs = resolveDisplayPreferencesFromHeaders({
      [timestateLocaleHeader]: "hi-IN",
      "accept-language": "en-US",
    });
    expect(prefs.locale).toBe("hi-IN");
  });

  it("falls back to accept-language", () => {
    const prefs = resolveDisplayPreferencesFromHeaders({
      "accept-language": "ur-IN, en;q=0.8",
    });
    expect(prefs.locale).toBe("ur-IN");
  });

  it("applies optional currency and time zone headers", () => {
    const prefs = resolveDisplayPreferencesFromHeaders({
      [timestateLocaleHeader]: "en-IN",
      [timestateCurrencyHeader]: "usd",
      [timestateTimeZoneHeader]: "Asia/Kolkata",
    });
    expect(prefs).toMatchObject({
      locale: "en-IN",
      currency: "USD",
      timeZone: "Asia/Kolkata",
    });
  });
});

describe("pickLocaleFromAcceptLanguage", () => {
  it("matches language-only tags to a supported regional locale", () => {
    expect(pickLocaleFromAcceptLanguage("hi")).toBe("hi-IN");
  });
});
