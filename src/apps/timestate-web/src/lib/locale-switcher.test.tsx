import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildIntlConfigForPreferences,
  buildUseIntlProviderProps,
  type SupportedLocale,
} from "@timestate/feature-intl";

import { LocaleSwitcherControl, localeSwitchHref } from "./locale-switcher.js";

afterEach(cleanup);
function fixture(locale: SupportedLocale, blocked = false) {
  const props = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale }));
  const change = vi.fn(() => true);
  render(
    <IntlProvider
      locale={props.locale}
      messages={props.messages}
      timeZone={props.timeZone}
      formats={props.formats}
    >
      <div dir={locale === "ur-IN" ? "rtl" : "ltr"}>
        <LocaleSwitcherControl locale={locale} blocked={blocked} onChange={change} />
      </div>
    </IntlProvider>,
  );
  const trigger = screen.getByRole("button", { name: new RegExp(locale) });
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog");
  return { change, trigger, dialog };
}
describe("locale selector", () => {
  it("preserves query, hash and only an exact locale path prefix", () => {
    expect(localeSwitchHref("/en-IN/library?q=sample#item", "en-IN", "ur-IN")).toBe(
      "/ur-IN/library?q=sample#item",
    );
    expect(localeSwitchHref("/en-IN?x=1", "en-IN", "en-US")).toBe("/en-US?x=1");
    expect(localeSwitchHref("/en-INDIA/library", "en-IN", "ur-IN")).toBeNull();
  });
  it("names the trigger, distinguishes the selected option, and chooses a single locale", () => {
    const { change, trigger, dialog } = fixture("en-IN");
    expect(trigger.getAttribute("aria-label")).toContain("English");
    const options = within(dialog).getAllByRole("button");
    expect(options).toHaveLength(4);
    expect(options.filter((o) => o.getAttribute("aria-pressed") === "true")).toHaveLength(1);
    fireEvent.click(within(dialog).getByRole("button", { name: /en-US/ }));
    expect(change).toHaveBeenCalledExactlyOnceWith("en-US");
  });
  it("shows the busy status and prevents changing locales during processing", () => {
    const { change, dialog } = fixture("en-US", true);
    expect(within(dialog).getByRole("status")).toBeTruthy();
    for (const option of within(dialog).getAllByRole("button")) {
      expect(option).toHaveProperty("disabled", true);
      fireEvent.click(option);
    }
    expect(change).not.toHaveBeenCalled();
  });
  it("isolates LTR codes and native labels in RTL, and clicking selected locale does not mutate", () => {
    const { change, dialog } = fixture("ur-IN");
    const selected = within(dialog).getByRole("button", { name: /ur-IN/ });
    expect(selected.getAttribute("aria-pressed")).toBe("true");
    for (const option of within(dialog).getAllByRole("button")) {
      expect(option.querySelector("bdi[dir=ltr]")?.textContent).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
      expect(option.querySelector("bdi:not([dir])")).toBeTruthy();
    }
    fireEvent.click(selected);
    expect(change).not.toHaveBeenCalled();
  });
});
