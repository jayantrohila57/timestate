import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute } from "@tanstack/react-router";

import { ShellSectionState } from "@timestate/feature-shell-kit";
import {
  PersonalSessions,
  usePersonalSessions,
  useRevokeOtherPersonalSessions,
  useRevokePersonalSession,
} from "@timestate/module-auth/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/$locale/_authenticated/account/security/sessions/")({
  component: SecurityPage,
});

function SecurityPage() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext();
  const scope = authScope(locale as SupportedLocale, session.id);
  const query = usePersonalSessions(scope, { query: {}, params: {}, body: {} });
  const revoke = useRevokePersonalSession(scope);
  const revokeOthers = useRevokeOtherPersonalSessions(scope);
  let state: "loading" | "error" | "empty" | "data" = "empty";
  if (query.isPending) state = "loading";
  else if (query.isError) state = "error";
  else if (query.data) state = "data";
  return (
    <ShellSectionState state={state}>
      {query.data && (
        <PersonalSessions
          sessions={query.data}
          locale={locale}
          pending={revoke.isPending || revokeOthers.isPending}
          onRevoke={(id) => revoke.mutateAsync({ query: {}, params: { id }, body: {} })}
          onRevokeOthers={() => revokeOthers.mutateAsync({ query: {}, params: {}, body: {} })}
        />
      )}
    </ShellSectionState>
  );
}
