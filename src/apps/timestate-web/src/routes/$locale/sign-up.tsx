import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { ApiFailure } from "@timestate/feature-query-kit";
import { type SignUpInput, useAuthSignUp, WebAuthForm } from "@timestate/module-auth/client";

import { authScope, authSessionQueryOptions, clearAuthCache } from "@/lib/auth-query";
import { envelopeFeedbackMessage } from "@/lib/envelope-feedback";

export const Route = createFileRoute("/$locale/sign-up")({
  beforeLoad: async ({ context, params }) => {
    const session = await (context as RouterContext).queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (session)
      throw redirect({ to: "/$locale/workspace", params: { locale: params.locale }, search: {} });
  },
  component: SignUpPage,
});

function SignUpPage() {
  const t = useTranslations("Auth");
  const { locale } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const scope = authScope(locale as SupportedLocale);
  const mutation = useAuthSignUp(scope);

  async function submit(input: SignUpInput) {
    setFeedback(null);
    setTransitioning(true);
    try {
      await mutation.mutateAsync({ query: {}, params: {}, body: input });
      await clearAuthCache(queryClient, scope);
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
      mode="sign-up"
      title={t("signUp")}
      nameLabel={t("name")}
      emailLabel={t("email")}
      passwordLabel={t("password")}
      submitLabel={t("submitSignUp")}
      footerLabel={t("hasAccount")}
      pending={mutation.isPending || transitioning}
      feedback={feedback}
      onSubmit={submit}
      renderFooterLink={(className) => (
        <Link
          to="/$locale/sign-in"
          params={{ locale }}
          search={{ redirect: undefined }}
          className={className}
        >
          {t("signIn")}
        </Link>
      )}
    />
  );
}
