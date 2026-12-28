import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { WebAccountSection } from "@/lib/account-section";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  return (
    <WebAccountSection
      parent={urlRegistry.web.account}
      routes={urlNavigation.web.personal}
      locale={locale}
      personal
    >
      <Outlet />
    </WebAccountSection>
  );
}
