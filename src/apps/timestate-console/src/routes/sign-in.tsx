import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { fetchAuthSession, signIn } from "@/lib/auth-api";
import { authSessionQueryKey } from "@/lib/auth-query";
import { consoleApiPreferences } from "@/lib/console-intl";
import { envelopeFeedbackMessage } from "@/lib/envelope-feedback";
import { sessionHasAdminRole } from "@/lib/session-roles";

const signInSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/sign-in")({
  validateSearch: signInSearchSchema,
  component: SignInPage,
});

function SignInPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      signIn({
        email: email.trim(),
        password,
      }),
    onSuccess: async (envelope) => {
      if (envelope.status !== "success") {
        setFeedback(envelopeFeedbackMessage(consoleApiPreferences, envelope));
        return;
      }
      await queryClient.invalidateQueries({ queryKey: authSessionQueryKey });
      const session = await fetchAuthSession();
      if (session === null) {
        setFeedback("Signed in but session was not found. Try again.");
        return;
      }
      if (!sessionHasAdminRole(session.roles)) {
        await navigate({ to: "/forbidden" });
        return;
      }
      if (redirect) {
        window.location.assign(redirect);
        return;
      }
      await navigate({ to: "/dashboard" });
    },
  });

  return (
    <section className="mx-auto max-w-md space-y-6 pt-12">
      <h1 className="text-2xl font-semibold text-white">Sign in</h1>
      <p className="text-sm text-neutral-400">
        Admin operators only. Use an account with the admin role.
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setFeedback(null);
          mutation.mutate();
        }}
      >
        <label className="block space-y-1 text-sm">
          <span className="text-neutral-300">Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="text-neutral-300">Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-white"
          />
        </label>
        {feedback !== null ? (
          <p className="text-sm text-amber-400" role="alert">
            {feedback}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full rounded-md bg-sky-600 px-4 py-2 font-medium text-white hover:bg-sky-500 disabled:opacity-50"
        >
          {mutation.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </section>
  );
}
