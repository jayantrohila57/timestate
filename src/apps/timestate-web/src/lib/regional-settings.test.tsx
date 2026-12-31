import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import { PersonalCurrencyFormats, PersonalLanguageRegion } from "@timestate/module-auth/client";

afterEach(cleanup);
const labels = getMessages("en-IN").AuthSections;

async function choose(label: string, value: string | RegExp) {
  fireEvent.click(screen.getByTitle(label));
  fireEvent.click(await screen.findByRole("menuitemradio", { name: value }));
}

describe("regional settings controls", () => {
  it("allows only supported language and region combinations and changes time zone", async () => {
    const changeLocale = vi.fn();
    const changePreferences = vi.fn();
    const { rerender } = render(
      <PersonalLanguageRegion
        locale="en-IN"
        preferences={{ locale: "en-IN" }}
        onLocaleChange={changeLocale}
        onPreferenceChange={changePreferences}
      />,
    );
    await choose(
      labels.region,
      new Intl.DisplayNames(["en-IN"], { type: "region" }).of("US") ?? "US",
    );
    expect(changeLocale).toHaveBeenCalledWith("en-US");
    await choose(
      labels.language,
      new Intl.DisplayNames(["en-IN"], { type: "language" }).of("hi") ?? "hi",
    );
    expect(changeLocale).toHaveBeenCalledWith("hi-IN");
    await choose(labels.displayTimeZone, "UTC");
    expect(changePreferences).toHaveBeenCalledWith({ timeZone: "UTC" });
    rerender(
      <PersonalLanguageRegion
        locale="hi-IN"
        preferences={{ locale: "hi-IN" }}
        onLocaleChange={changeLocale}
        onPreferenceChange={changePreferences}
      />,
    );
    const region = screen.getByRole("button", {
      name: new RegExp(`^${getMessages("hi-IN").AuthSections.region} `),
    });
    expect((region as HTMLButtonElement).disabled).toBe(true);
  });

  it("updates currency display, date style, hour cycle and grouping independently", async () => {
    const change = vi.fn();
    render(
      <PersonalCurrencyFormats
        locale="en-IN"
        preferences={{ locale: "en-IN" }}
        onPreferenceChange={change}
      />,
    );
    for (const [name, value, expected] of [
      [labels.currency, /^JPY ·/, { currency: "JPY" }],
      [labels.displayCurrencyStyle, labels.displayCurrencyCode, { currencyDisplay: "code" }],
      [labels.displayDateStyle, labels.displayLong, { dateStyle: "long" }],
      [labels.displayHourCycle, labels.displayHour24, { hour12: false }],
      [labels.displayNumberGrouping, labels.displayGroupingOff, { useGrouping: false }],
    ] as const) {
      await choose(name, value);
      expect(change).toHaveBeenCalledWith(expected);
    }
  });
});
