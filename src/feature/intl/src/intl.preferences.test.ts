import { describe, expect, it } from "vitest";
import { formatPresetNames } from "./intl.formats.js";
import { buildIntlConfigForPreferences } from "./intl.preferences.js";

describe("buildIntlConfigForPreferences", () => {
  it("keeps Hindi messages with an explicit display currency", () => {
    const config = buildIntlConfigForPreferences({
      locale: "hi-IN",
      currency: "USD",
    });
    expect(config.locale).toBe("hi-IN");
    expect(config.messages.Auth.signIn).toBe("साइन इन");
    expect(config.formats.number?.[formatPresetNames.currency]?.currency).toBe("USD");
    expect(config.timeZone).toBe("Asia/Kolkata");
  });
});
