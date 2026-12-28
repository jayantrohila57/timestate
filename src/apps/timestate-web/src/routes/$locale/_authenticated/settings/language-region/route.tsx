import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { SettingsFamily } from "@/lib/account-section";

export const Route = createFileRoute("/$locale/_authenticated/settings/language-region")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  const section = urlNavigation.web.settingsSections.find(
    (section) => section.parent.path === urlRegistry.web.languageRegion.path,
  );
  if (!section) throw new Error("Missing Account section");
  return (
    <SettingsFamily routes={section.children} locale={locale}>
      <Outlet />
    </SettingsFamily>
  );
}
