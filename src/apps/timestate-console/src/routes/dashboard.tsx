import type { RouterContext } from "@/router-context";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { ConsoleAccountPanel, useAuthSignOut } from "@timestate/module-auth/client";

import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";
import { sessionHasAdminRole } from "@/lib/session-roles";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async ({ context, location }) => {
    const { queryClient } = context as RouterContext;
    const session = await queryClient.fetchQuery(authSessionQueryOptions());
    if (session === null) {
      throw redirect({
        to: "/sign-in",
        search: { redirect: location.href },
      });
    }
    if (!sessionHasAdminRole(session.roles)) {
      throw redirect({ to: "/forbidden" });
    }
    return { session };
  },
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionQuery = useQuery(authSessionQueryOptions());
  const scope = authScope();
  const signOutMutation = useAuthSignOut(scope);
  const session = sessionQuery.isSuccess ? sessionQuery.data : null;

  useEffect(() => {
    if (!sessionQuery.isSuccess) return;
    if (!session) void navigate({ to: "/sign-in" });
    else if (!sessionHasAdminRole(session.roles)) void navigate({ to: "/forbidden" });
  }, [navigate, session, sessionQuery.isSuccess]);

  function signOut() {
    signOutMutation.mutate(
      { query: {}, params: {}, body: {} },
      {
        onSuccess: async () => {
          await clearAuthCache(queryClient, scope);
          queryClient.setQueryData(authSessionQueryKey, null);
          await navigate({ to: "/sign-in" });
        },
      },
    );
  }

  return (
    <ConsoleAccountPanel
      session={session && sessionHasAdminRole(session.roles) ? session : null}
      pending={signOutMutation.isPending}
      onSignOut={signOut}
    />
  );
}
