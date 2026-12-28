import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { SettingsFamily } from "@/lib/account-section";

export const Route = createFileRoute("/$locale/_authenticated/settings/appearance")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  const section = urlNavigation.web.settingsSections.find(
    (section) => section.parent.path === urlRegistry.web.appearance.path,
  );
  if (!section) throw new Error("Missing Account section");
  return (
    <SettingsFamily routes={section.children} locale={locale}>
      <Outlet />
    </SettingsFamily>
  );
}
