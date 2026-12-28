import { createFileRoute } from "@tanstack/react-router";

import { PersonalPermissions } from "@timestate/module-auth/client";

export const Route = createFileRoute("/$locale/_authenticated/account/security/permissions/")({
  component: Page,
});
function Page() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext();
  return <PersonalPermissions locale={locale} roles={session.roles} />;
}
