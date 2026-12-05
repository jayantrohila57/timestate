import { isValidTimeZone } from "@timestate/packages-time";
import { describe, expect, it } from "vitest";
import { buildNextIntlRequestConfig, getRegionalLocaleProfile } from "./intl.profile.js";

describe("getRegionalLocaleProfile", () => {
  it("maps India locales to INR and Asia/Kolkata", () => {
    for (const locale of ["en-IN", "hi-IN", "ur-IN"] as const) {
      const profile = getRegionalLocaleProfile(locale);
      expect(profile.currency).toBe("INR");
      expect(profile.region).toBe("IN");
      expect(isValidTimeZone(profile.timeZone)).toBe(true);
      expect(profile.formats.number?.["currency"]?.currency).toBe("INR");
    }
  });

  it("maps en-US to USD and US timezone", () => {
    const profile = getRegionalLocaleProfile("en-US");
    expect(profile.currency).toBe("USD");
    expect(profile.region).toBe("US");
    expect(profile.timeZone).toBe("America/New_York");
    expect(profile.formats.number?.["currency"]?.currency).toBe("USD");
  });

  it("falls back to default for unknown locale", () => {
    const profile = getRegionalLocaleProfile("fr-FR");
    expect(profile.locale).toBe("en-IN");
  });
});

describe("buildNextIntlRequestConfig", () => {
  it("returns messages and formatting for next-intl", () => {
    const config = buildNextIntlRequestConfig("hi-IN");
    expect(config.locale).toBe("hi-IN");
    expect(config.messages.Auth.signIn).toBe("साइन इन");
    expect(config.timeZone).toBe("Asia/Kolkata");
    expect(config.formats.dateTime?.["dateShort"]).toBeDefined();
  });
});
