import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import type { SessionUser } from "@/lib/auth-api";
import { signOut } from "@/lib/auth-api";
import { authSessionQueryKey, authSessionQueryOptions } from "@/lib/auth-query";
import { sessionHasAdminRole } from "@/lib/session-roles";
import type { RouterContext } from "@/router-context";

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
  const { session } = Route.useRouteContext() as { session: SessionUser };
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionQuery = useQuery(authSessionQueryOptions());

  const signOutMutation = useMutation({
    mutationFn: () => signOut(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authSessionQueryKey });
      await navigate({ to: "/sign-in" });
    },
  });

  if (!sessionQuery.isSuccess) {
    return <p className="text-neutral-400">Loading session…</p>;
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Dashboard</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Operator home for user management, audit, and health — coming next.
          </p>
        </div>
        <button
          type="button"
          onClick={() => signOutMutation.mutate()}
          disabled={signOutMutation.isPending}
          className="rounded-md border border-neutral-600 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-800 disabled:opacity-50"
        >
          Sign out
        </button>
      </div>
      <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-4 text-sm">
        <p className="text-neutral-300">Signed in as</p>
        <p className="font-mono text-white">{session.id}</p>
        <p className="mt-2 text-neutral-500">roles: {session.roles.join(", ")}</p>
      </div>
    </section>
  );
}
