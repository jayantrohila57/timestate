import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { signOut } from "@/lib/auth-api";
import { authSessionQueryKey } from "@/lib/auth-query";

export const Route = createFileRoute("/forbidden")({
  component: ForbiddenPage,
});

function ForbiddenPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const signOutMutation = useMutation({
    mutationFn: () => signOut(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: authSessionQueryKey });
      await navigate({ to: "/sign-in" });
    },
  });

  return (
    <section className="mx-auto max-w-lg space-y-4 pt-12 text-center">
      <h1 className="text-2xl font-semibold text-white">Access denied</h1>
      <p className="text-neutral-400">
        This console requires the <span className="font-mono text-neutral-300">admin</span> role on
        your account.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => signOutMutation.mutate()}
          disabled={signOutMutation.isPending}
          className="rounded-md bg-neutral-800 px-4 py-2 text-sm text-white hover:bg-neutral-700"
        >
          Sign out
        </button>
        <Link to="/sign-in" className="rounded-md border border-neutral-600 px-4 py-2 text-sm">
          Back to sign-in
        </Link>
      </div>
    </section>
  );
}
