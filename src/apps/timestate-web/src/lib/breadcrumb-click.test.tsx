import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createTranslator, IntlProvider } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildIntlConfigForPreferences,
  buildUseIntlProviderProps,
  type SupportedLocale,
} from "@timestate/feature-intl";
import { RegistryBreadcrumbs, UrlPresentationProvider } from "@timestate/feature-url-registry";
import { routeHref, urlLocales, urlRegistry } from "@timestate/packages-config/url-registry";

afterEach(cleanup);
function fixture(app: "web", pathname: string, locale: SupportedLocale = "en-IN") {
  const config = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale }));
  const navigate = vi.fn();
  render(
    <IntlProvider
      locale={config.locale}
      messages={config.messages}
      timeZone={config.timeZone}
      formats={config.formats}
    >
      <UrlPresentationProvider actorKey="test">
        <RegistryBreadcrumbs
          app={app}
          roles={["user"]}
          pathname={pathname}
          fallbackLabel="Fallback"
          onNavigate={navigate}
        />
      </UrlPresentationProvider>
    </IntlProvider>,
  );
  return navigate;
}

describe("breadcrumb click-only child menu", () => {
  it("does not open on hover, opens by clicking, preserves the parent link, and closes on child navigation", async () => {
    const navigate = fixture("web", "/en-IN/library/history/example");
    const trigger = screen.getByRole("button", { name: "Pages in Library" });
    fireEvent.mouseEnter(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(trigger);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    expect(screen.getByRole("link", { name: "Library" }).getAttribute("href")).toBe(
      "/en-IN/library",
    );
    fireEvent.click(screen.getByRole("link", { name: "Import History", current: "page" }));
    expect(navigate).toHaveBeenCalledWith("/en-IN/library/history");
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("false"));
  });
  it("keeps a disclosure-only parent free of invented parent navigation", async () => {
    fixture("web", "/en-IN/banking/bank-accounts");
    const trigger = screen.getByRole("button", { name: "Pages in Banking" });
    fireEvent.click(trigger);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    expect(screen.queryByRole("link", { name: "Banking" })).toBeNull();
    expect(screen.getByRole("link", { name: "Bank Accounts" })).toBeTruthy();
  });
  it.each(urlLocales)("retains the registered Resources breadcrumb in %s", async (locale) => {
    const config = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale }));
    const t = createTranslator({ locale, messages: config.messages });
    fixture("web", routeHref(urlRegistry.web.history, { locale }), locale);
    const trigger = screen.getByRole("button", {
      name: t("Shell.breadcrumbChildren", { label: t("Web.nav.library") }),
    });
    fireEvent.click(trigger);
    await waitFor(() => expect(trigger.getAttribute("aria-expanded")).toBe("true"));
    expect(screen.queryByText(t("Web.nav.storage"))).toBeNull();
    expect(screen.queryByText(t("Web.nav.activity"))).toBeNull();
  });
});
