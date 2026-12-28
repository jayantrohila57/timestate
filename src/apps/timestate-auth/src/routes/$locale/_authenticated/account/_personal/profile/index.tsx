import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute } from "@tanstack/react-router";

import { ShellSectionState } from "@timestate/feature-shell-kit";
import {
  PersonalProfile,
  usePersonalProfile,
  useUpdatePersonalProfile,
} from "@timestate/module-auth/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/$locale/_authenticated/account/_personal/profile/")({
  component: AccountPage,
});

function AccountPage() {
  const { locale } = Route.useParams();
  const { session } = Route.useRouteContext();
  const scope = authScope(locale as SupportedLocale, session.id);
  const input = { query: {}, params: {}, body: {} };
  const profile = usePersonalProfile(scope, input);
  const save = useUpdatePersonalProfile(scope);
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (profile.isPending) state = "loading";
  else if (profile.isError) state = "error";
  else if (profile.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {profile.data && (
        <PersonalProfile
          profile={profile.data}
          locale={locale}
          pending={save.isPending}
          onSave={(name) => save.mutateAsync({ query: {}, params: {}, body: { name } })}
        />
      )}
    </ShellSectionState>
  );
}
