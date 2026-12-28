import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { AuthSection } from "@/lib/auth-section";

export const Route = createFileRoute("/$locale/_authenticated/account/language-region")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  const section = urlNavigation.auth.sections.find(
    (section) => section.parent.path === urlRegistry.auth.languageRegion.path,
  );
  if (!section) throw new Error("Missing Account section");
  return (
    <AuthSection parent={section.parent} routes={section.children} locale={locale}>
      <Outlet />
    </AuthSection>
  );
}
