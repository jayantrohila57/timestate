import { describe, expect, it } from "vitest";

import { defaultLocale, supportedLocales } from "./intl.locales.js";
import { getMessages, messageCatalogs } from "./intl.messages.js";

describe("getMessages", () => {
  it("loads each supported catalog", () => {
    for (const locale of supportedLocales) {
      expect(messageCatalogs[locale].Common.appName).toBe("Timestate");
    }
  });

  it("falls back to default for unknown locale", () => {
    expect(getMessages("fr-FR")).toBe(messageCatalogs[defaultLocale]);
  });

  it("returns Hindi copy for hi-IN", () => {
    expect(getMessages("hi-IN").Auth.signIn).toBe("साइन इन");
  });
});
