import type { RouteId } from "@timestate/packages-config/url-registry";
import type { ReactNode } from "react";

import { act, cleanup, render, screen } from "@testing-library/react";
import { LibraryIcon } from "lucide-react";
import { createTranslator, IntlProvider } from "use-intl";
import { afterEach, describe, expect, it } from "vitest";

import { getMessages } from "@timestate/feature-intl";
import { SectionFrame, SectionTabs, WorkspaceDialogPage } from "@timestate/feature-shell-kit";
import {
  UrlPresentationProvider,
  useUrlPresentationActions,
} from "@timestate/feature-url-registry";
import { routeHref, urlLocales, urlRegistry } from "@timestate/packages-config/url-registry";

import { sectionIcons, useLibraryRouteTitle } from "@/lib/library-navigation";
import { useCurrentPagePresentation } from "@/lib/page-presentation";

afterEach(cleanup);

const samples = [
  ["web.overview", urlRegistry.web.overview],
  ["web.library", urlRegistry.web.library],
  ["web.history", urlRegistry.web.history],
  ["web.bankAccounts", urlRegistry.web.bankAccounts],
  ["web.notifications", urlRegistry.web.notifications],
] as const;

function fixture(locale: (typeof urlLocales)[number], child: ReactNode) {
  return (
    <IntlProvider locale={locale} messages={getMessages(locale)} timeZone="UTC">
      <UrlPresentationProvider actorKey="synthetic">{child}</UrlPresentationProvider>
    </IntlProvider>
  );
}
function RouteFrame({ pathname }: { pathname: string }) {
  const view = useCurrentPagePresentation(pathname, "web.library");
  useLibraryRouteTitle(pathname);
  return (
    <SectionFrame
      title={view.title}
      description={view.description}
      icon={sectionIcons[view.icon as keyof typeof sectionIcons]}
    >
      <p>Record content</p>
    </SectionFrame>
  );
}

describe("registry-driven page identity", () => {
  it.each(urlLocales)(
    "renders one localized icon/title/description across static routes in %s",
    (locale) => {
      const t = createTranslator({ locale, messages: getMessages(locale) });
      const initial = routeHref(urlRegistry.web.overview, { locale });
      const view = render(fixture(locale, <RouteFrame pathname={initial} />));
      for (const [id, route] of samples) {
        view.rerender(fixture(locale, <RouteFrame pathname={routeHref(route, { locale })} />));
        expect(screen.getAllByRole("heading", { level: 1 }), id).toHaveLength(1);
        expect(screen.getByRole("heading", { name: t(route.titleKey), level: 1 })).toBeTruthy();
        expect(screen.getByText(t(route.descriptionKey))).toBeTruthy();
        expect(
          view.container
            .querySelector('[data-slot="page-heading-icon"]')
            ?.getAttribute("aria-hidden"),
        ).toBe("true");
        expect(document.title).toBe(`${t(route.titleKey)} · ${t("Common.appName")}`);
      }
      view.unmount();
      expect(document.title).toBe(t("Common.appName"));
    },
  );
  it("does not place a dynamic record identifier into title or description", () => {
    const synthetic = "synthetic-private-batch-123";
    const view = render(
      fixture(
        "en-IN",
        <RouteFrame
          pathname={routeHref(urlRegistry.web.historyDetail, {
            locale: "en-IN",
            uploadId: synthetic,
          })}
        />,
      ),
    );
    expect(document.title).not.toContain(synthetic);
    expect(view.container.textContent).not.toContain(synthetic);
    expect(screen.getByText("Record content")).toBeTruthy();
  });
  it("resolves runtime presentation keys consistently through the actor-scoped store", () => {
    let actions: ReturnType<typeof useUrlPresentationActions>;
    function Control() {
      actions = useUrlPresentationActions();
      return <RouteFrame pathname="/en-IN/library" />;
    }
    render(fixture("en-IN", <Control />));
    const t = createTranslator({ locale: "en-IN", messages: getMessages("en-IN") });
    act(() => {
      actions.setRoutePresentation("web.library" satisfies RouteId, {
        titleKey: urlRegistry.web.history.titleKey,
        descriptionKey: urlRegistry.web.history.descriptionKey,
      });
    });
    expect(screen.getByRole("heading", { name: t(urlRegistry.web.history.titleKey) })).toBeTruthy();
    expect(screen.getByText(t(urlRegistry.web.history.descriptionKey))).toBeTruthy();
    expect(document.title).toContain(t(urlRegistry.web.history.titleKey));
  });
  it("shares the same heading identity with tabs and modal pages without duplicating H1", () => {
    const view = render(
      <div dir="rtl" style={{ width: 320 }}>
        <SectionTabs
          label="Resources"
          sectionPath="/library"
          title="Library"
          description="Documents"
          icon={LibraryIcon}
          items={[{ value: "library", label: "Library tab", href: "/library" }]}
          active="library"
          onNavigate={() => undefined}
        >
          <p>Tab content</p>
        </SectionTabs>
        <WorkspaceDialogPage title="Activity" description="Account events" icon={LibraryIcon}>
          <p>Activity content</p>
        </WorkspaceDialogPage>
      </div>,
    );
    expect(view.container.querySelectorAll('[data-slot="page-heading"]')).toHaveLength(2);
    expect(view.container.querySelectorAll('[data-slot="page-heading-icon"]')).toHaveLength(2);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 2, name: "Activity" })).toBeTruthy();
    expect(
      view.container.querySelector('[data-slot="workspace-dialog-page-title"]')?.textContent,
    ).toBe("Activity");
    expect(screen.getByRole("tab", { name: "Library tab" }).getAttribute("aria-selected")).toBe(
      "true",
    );
  });
});
