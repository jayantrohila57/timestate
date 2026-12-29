import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildTimestateRequestHeaders,
  resolveDisplayPreferencesFromHeaders,
} from "../api/intl.headers.js";
import {
  deviceDateTimeFormatter,
  deviceNumberFormatter,
  getDevicePreferencesSnapshot,
  getPreferredDeviceLocale,
  parseDeviceDisplayPreferences,
  saveDeviceDisplayPreferences,
  subscribeDeviceDisplayPreferences,
} from "./intl.device-preferences.js";
import { buildIntlConfigForPreferences } from "./intl.preferences.js";

beforeEach(() => {
  const values = new Map<string, string>();
  const events = new EventTarget();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
    dispatchEvent: events.dispatchEvent.bind(events),
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  });
  saveDeviceDisplayPreferences("en-IN", {
    currency: undefined,
    timeZone: undefined,
    hour12: undefined,
    dateStyle: undefined,
    useGrouping: undefined,
    currencyDisplay: undefined,
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("device-local regional formatting", () => {
  it("persists supported locale and overrides, broadcasts changes, and resets individual values", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeDeviceDisplayPreferences(listener);
    saveDeviceDisplayPreferences("en-US", { timeZone: "UTC", hour12: false, useGrouping: false });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getPreferredDeviceLocale()).toBe("en-US");
    expect(parseDeviceDisplayPreferences("en-US", getDevicePreferencesSnapshot())).toMatchObject({
      locale: "en-US",
      timeZone: "UTC",
      hour12: false,
      useGrouping: false,
    });
    // Explicit URL locale is authoritative while display overrides survive.
    expect(parseDeviceDisplayPreferences("ur-IN")).toMatchObject({
      locale: "ur-IN",
      timeZone: "UTC",
    });
    saveDeviceDisplayPreferences("en-US", { timeZone: undefined });
    expect(parseDeviceDisplayPreferences("en-US").timeZone).toBeUndefined();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    saveDeviceDisplayPreferences("en-IN");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("honors real number, time and date overrides and preserves explicit record currency", () => {
    saveDeviceDisplayPreferences("en-IN", {
      currency: "USD",
      currencyDisplay: "code",
      useGrouping: false,
      timeZone: "UTC",
      hour12: false,
      dateStyle: "long",
    });
    const sample = deviceNumberFormatter("en-IN", { style: "currency" });
    expect(sample.resolvedOptions().currency).toBe("USD");
    expect(sample.resolvedOptions().currencyDisplay).toBe("code");
    expect(
      deviceNumberFormatter("en-IN", { style: "currency", currency: "JPY" }).resolvedOptions()
        .currency,
    ).toBe("JPY");
    expect(deviceNumberFormatter("en-IN").format(1234567)).toBe("1234567");
    const date = deviceDateTimeFormatter("en-IN", { dateStyle: "short", timeStyle: "short" });
    expect(date.resolvedOptions()).toMatchObject({
      timeZone: "UTC",
      hour12: false,
      dateStyle: "long",
    });
    const config = buildIntlConfigForPreferences(parseDeviceDisplayPreferences("en-IN"));
    expect(config.timeZone).toBe("UTC");
    expect(config.formats.number?.["currency"]).toMatchObject({
      currency: "USD",
      currencyDisplay: "code",
      useGrouping: false,
    });
    expect(config.formats.dateTime?.["dateTime"]).toMatchObject({
      dateStyle: "long",
      hour12: false,
    });
  });

  it("round trips headers without rejecting bad display metadata", () => {
    const prefs = {
      locale: "en-IN" as const,
      currency: "JPY",
      timeZone: "Asia/Tokyo",
      hour12: false,
      dateStyle: "short" as const,
      useGrouping: true,
      currencyDisplay: "code" as const,
    };
    expect(resolveDisplayPreferencesFromHeaders(buildTimestateRequestHeaders(prefs))).toEqual(
      prefs,
    );
    const invalid = resolveDisplayPreferencesFromHeaders({
      "timestate-locale": "en-US",
      "timestate-timezone": "not-zone",
      "timestate-currency": "invalid",
      "timestate-hour12": "bad",
    });
    expect(invalid.locale).toBe("en-US");
    expect(invalid.timeZone).toBeUndefined();
    expect(invalid.currency).toBeUndefined();
    expect(parseDeviceDisplayPreferences("en-IN", "invalid JSON")).toEqual({ locale: "en-IN" });
  });
});
