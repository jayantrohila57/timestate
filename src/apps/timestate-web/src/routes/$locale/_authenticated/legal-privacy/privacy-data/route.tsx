import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { WebAccountSection } from "@/lib/account-section";

export const Route = createFileRoute("/$locale/_authenticated/legal-privacy/privacy-data")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  const section = urlNavigation.web.legalPrivacy.find(
    (section) => section.parent.path === urlRegistry.web.privacyData.path,
  );
  if (!section) throw new Error("Missing Account section");
  return (
    <WebAccountSection parent={section.parent} routes={section.children} locale={locale}>
      <Outlet />
    </WebAccountSection>
  );
}
