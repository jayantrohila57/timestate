import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { WebAccountSection } from "@/lib/account-section";

export const Route = createFileRoute("/$locale/_authenticated/settings")({ component: Layout });
function Layout() {
  const { locale } = Route.useParams();
  return (
    <WebAccountSection
      parent={urlRegistry.web.settings}
      routes={[
        urlRegistry.web.settings,
        ...urlNavigation.web.settingsSections.map((section) => section.parent),
      ]}
      locale={locale}
      exactParent
    >
      <Outlet />
    </WebAccountSection>
  );
}
