import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect as routeRedirect,
  useNavigate,
} from "@tanstack/react-router";
import { useState } from "react";
import { useTranslations } from "use-intl";
import { z } from "zod";

import { ApiFailure } from "@timestate/feature-query-kit";
import {
  type AuthCredentials,
  localAuthRedirect,
  useAuthSignIn,
  WebAuthForm,
} from "@timestate/module-auth/client";

import { authScope, authSessionQueryOptions, clearAuthCache } from "@/lib/auth-query";
import { envelopeFeedbackMessage } from "@/lib/envelope-feedback";

const signInSearchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/$locale/sign-in")({
  validateSearch: signInSearchSchema,
  beforeLoad: async ({ context, params }) => {
    const session = await (context as RouterContext).queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (session)
      throw routeRedirect({
        to: "/$locale/workspace",
        params: { locale: params.locale },
        search: {},
      });
  },
  component: SignInPage,
});

function SignInPage() {
  const t = useTranslations("Auth");
  const { locale } = Route.useParams();
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const scope = authScope(locale as SupportedLocale);
  const mutation = useAuthSignIn(scope);

  async function submit(input: AuthCredentials) {
    setFeedback(null);
    setTransitioning(true);
    try {
      await mutation.mutateAsync({ query: {}, params: {}, body: input });
      await clearAuthCache(queryClient, scope);
      const destination = localAuthRedirect(redirect, window.location.origin, `/${locale}/`);
      if (destination) {
        window.location.assign(destination);
        return;
      }
      await navigate({ to: "/$locale/workspace", params: { locale }, search: {} });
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
    <WebAuthForm
      mode="sign-in"
      title={t("signIn")}
      emailLabel={t("email")}
      passwordLabel={t("password")}
      submitLabel={t("submitSignIn")}
      footerLabel={t("noAccount")}
      pending={mutation.isPending || transitioning}
      feedback={feedback}
      onSubmit={submit}
      renderFooterLink={(className) => (
        <Link to="/$locale/sign-up" params={{ locale }} className={className}>
          {t("signUp")}
        </Link>
      )}
    />
  );
}
