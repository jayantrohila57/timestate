import { createFileRoute, Outlet } from "@tanstack/react-router";

import { urlNavigation, urlRegistry } from "@timestate/packages-config/url-registry";

import { AuthSection } from "@/lib/auth-section";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal")({
  component: Layout,
});
function Layout() {
  const { locale } = Route.useParams();
  return (
    <AuthSection
      parent={urlRegistry.auth.account}
      routes={urlNavigation.auth.personal}
      locale={locale}
      personal
    >
      <Outlet />
    </AuthSection>
  );
}
