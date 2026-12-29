import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import { PersonalCurrencyFormats, PersonalLanguageRegion } from "@timestate/module-auth/client";

afterEach(cleanup);
const labels = getMessages("en-IN").AuthSections;

describe("regional settings controls", () => {
  it("allows only supported language and region combinations and changes time zone", () => {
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
    fireEvent.change(screen.getByRole("combobox", { name: labels.region }), {
      target: { value: "en-US" },
    });
    expect(changeLocale).toHaveBeenCalledWith("en-US");
    fireEvent.change(screen.getByRole("combobox", { name: labels.language }), {
      target: { value: "hi" },
    });
    expect(changeLocale).toHaveBeenCalledWith("hi-IN");
    fireEvent.change(screen.getByRole("combobox", { name: labels.displayTimeZone }), {
      target: { value: "UTC" },
    });
    expect(changePreferences).toHaveBeenCalledWith({ timeZone: "UTC" });
    rerender(
      <PersonalLanguageRegion
        locale="hi-IN"
        preferences={{ locale: "hi-IN" }}
        onLocaleChange={changeLocale}
        onPreferenceChange={changePreferences}
      />,
    );
    const region = screen.getByRole("combobox", { name: getMessages("hi-IN").AuthSections.region });
    expect((region as HTMLSelectElement).disabled).toBe(true);
  });

  it("updates currency display, date style, hour cycle and grouping independently", () => {
    const change = vi.fn();
    render(
      <PersonalCurrencyFormats
        locale="en-IN"
        preferences={{ locale: "en-IN" }}
        onPreferenceChange={change}
      />,
    );
    for (const [name, value, expected] of [
      [labels.currency, "JPY", { currency: "JPY" }],
      [labels.displayCurrencyStyle, "code", { currencyDisplay: "code" }],
      [labels.displayDateStyle, "long", { dateStyle: "long" }],
      [labels.displayHourCycle, "false", { hour12: false }],
      [labels.displayNumberGrouping, "false", { useGrouping: false }],
    ] as const) {
      fireEvent.change(screen.getByRole("combobox", { name }), { target: { value } });
      expect(change).toHaveBeenCalledWith(expected);
    }
  });
});
