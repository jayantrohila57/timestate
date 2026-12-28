import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute, Link } from "@tanstack/react-router";

import { getMessages } from "@timestate/feature-intl";
import { ShellSectionState } from "@timestate/feature-shell-kit";
import { PersonalOverview, usePersonalProfile } from "@timestate/module-auth/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal/")({
  component: Page,
});
function Page() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext();
  const query = usePersonalProfile(authScope(locale as SupportedLocale, session.id), {
    query: {},
    params: {},
    body: {},
  });
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && (
        <PersonalOverview
          profile={query.data}
          locale={locale}
          roles={session.roles}
          profileLink={
            <Link to={urlRegistry.auth.profile.path} params={{ locale }}>
              {getMessages(locale).AuthSections.editProfile}
            </Link>
          }
        />
      )}
    </ShellSectionState>
  );
}
