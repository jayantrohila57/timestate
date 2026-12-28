import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { WebAccountSection } from "@/lib/account-section";

export const Route = createFileRoute("/$locale/_authenticated/account/security")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  const section = urlNavigation.web.accountSections.find(
    (section) => section.parent.path === urlRegistry.web.security.path,
  );
  if (!section) throw new Error("Missing Account section");
  return (
    <WebAccountSection parent={section.parent} routes={section.children} locale={locale}>
      <Outlet />
    </WebAccountSection>
  );
}
