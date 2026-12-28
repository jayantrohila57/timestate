import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { ConsoleForbiddenPanel, useAuthSignOut } from "@timestate/module-auth/client";

import { authScope, authSessionQueryKey, clearAuthCache } from "@/lib/auth-query";

export const Route = createFileRoute("/forbidden")({ component: ForbiddenPage });

function ForbiddenPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scope = authScope();
  const signOutMutation = useAuthSignOut(scope);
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
    <ConsoleForbiddenPanel
      pending={signOutMutation.isPending}
      onSignOut={signOut}
      renderSignInLink={(className) => (
        <Link to="/sign-in" className={className}>
          Back to sign-in
        </Link>
      )}
    />
  );
}
