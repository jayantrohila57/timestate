import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { ApiFailure } from "@timestate/feature-query-kit";
import {
  type AuthCredentials,
  ConsoleSignInForm,
  localAuthRedirect,
  useAuthSignIn,
} from "@timestate/module-auth/client";

import { fetchAuthSession } from "@/lib/auth-api";
import { authScope, authSessionQueryKey, clearAuthCache } from "@/lib/auth-query";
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
  const [feedback, setFeedback] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const scope = authScope();
  const mutation = useAuthSignIn(scope);

  async function submit(input: AuthCredentials) {
    setFeedback(null);
    setTransitioning(true);
    try {
      await mutation.mutateAsync({ query: {}, params: {}, body: input });
      await clearAuthCache(queryClient, scope);
      const session = await fetchAuthSession();
      queryClient.setQueryData(authSessionQueryKey, session);
      if (!session) {
        setFeedback("Signed in but session was not found. Try again.");
        return;
      }
      if (!sessionHasAdminRole(session.roles)) {
        await navigate({ to: "/forbidden" });
        return;
      }
      const destination = localAuthRedirect(redirect, window.location.origin);
      if (destination) {
        window.location.assign(destination);
        return;
      }
      await navigate({ to: "/dashboard" });
    } catch (error) {
      setFeedback(
        error instanceof ApiFailure
          ? envelopeFeedbackMessage(scope.preferences, {
              status: error.status,
              data: null,
              message: error.message,
              error: { code: error.code },
            })
          : error instanceof Error
            ? error.message
            : null,
      );
    } finally {
      setTransitioning(false);
    }
  }
  return (
    <ConsoleSignInForm
      pending={mutation.isPending || transitioning}
      feedback={feedback}
      onSubmit={submit}
    />
  );
}
