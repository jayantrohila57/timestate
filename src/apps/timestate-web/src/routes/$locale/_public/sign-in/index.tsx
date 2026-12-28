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

import { localizeErrorMessage } from "@timestate/feature-intl";
import { ApiFailure } from "@timestate/feature-query-kit";
import { type AuthCredentials, useAuthSignIn, WebAuthForm } from "@timestate/module-auth/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authDestinationPath } from "@/lib/auth-navigation";
import { authScope, authSessionQueryOptions, clearAuthCache } from "@/lib/auth-query";

const signInSearchSchema = z.object({
  redirect: z.string().optional(),
  returnTo: z.string().optional(),
});

export const Route = createFileRoute("/$locale/_public/sign-in/")({
  validateSearch: signInSearchSchema,
  beforeLoad: async ({ context, params, search }) => {
    const session = await (context as RouterContext).queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (session)
      throw routeRedirect({
        href: authDestinationPath(params.locale, search.returnTo, search.redirect),
      });
  },
  component: SignInPage,
});

function SignInPage() {
  const t = useTranslations("Auth");
  const errors = useTranslations("Errors");
  const { locale } = Route.useParams();
  const { redirect: legacyRedirect, returnTo } = Route.useSearch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [transitioning, setTransitioning] = useState(false);
  const scope = authScope(locale as SupportedLocale);
  function failureCopy(error: unknown) {
    if (!(error instanceof ApiFailure)) return errors("unexpected");
    return localizeErrorMessage(scope.preferences, error.code, errors("unexpected"));
  }
  const mutation = useAuthSignIn({
    ...scope,
    mutationFeedback: {
      pending: t("signInPending"),
      success: t("signInSuccess"),
      failure: failureCopy,
    },
  });

  async function submit(input: AuthCredentials) {
    setFeedback(null);
    setTransitioning(true);
    try {
      await mutation.mutateAsync({ query: {}, params: {}, body: input });
      await clearAuthCache(queryClient, scope);
      await navigate({
        href: authDestinationPath(locale, returnTo, legacyRedirect),
        replace: true,
      });
    } catch (error) {
      setFeedback(failureCopy(error));
    } finally {
      setTransitioning(false);
    }
  }

  return (
    <WebAuthForm
      mode="sign-in"
      locale={locale}
      sectionLabel={t("credentialsSection")}
      socialLabels={{
        google: t("googleSignIn"),
        github: t("githubSignIn"),
        googleUnavailable: t("googleUnavailable"),
        githubUnavailable: t("githubUnavailable"),
        emailSeparator: t("emailSeparator"),
      }}
      submittingLabel={t("signInPending")}
      validation={{
        email: t("invalidEmail"),
        password: t("requiredPassword"),
        passwordLength: t("passwordLength"),
        passwordMismatch: t("passwordMismatch"),
        name: t("requiredName"),
      }}
      title={t("signIn")}
      description={t("signInDescription")}
      emailLabel={t("email")}
      passwordLabel={t("password")}
      showPasswordLabel={t("showPassword")}
      hidePasswordLabel={t("hidePassword")}
      submitLabel={t("submitSignIn")}
      footerLabel={t("noAccount")}
      pending={mutation.isPending || transitioning}
      feedback={feedback}
      onSubmit={submit}
      renderFooterLink={(linkProps) => (
        <Link
          to={urlRegistry.web.signUp.path}
          params={{ locale }}
          search={{ returnTo, redirect: legacyRedirect }}
          {...linkProps}
        >
          {t("signUp")}
        </Link>
      )}
    />
  );
}
