import type { SupportedLocale } from "@timestate/feature-intl";

import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { localizeErrorMessage } from "@timestate/feature-intl";
import { ApiFailure } from "@timestate/feature-query-kit";
import {
  useAuthProviders,
  useRequestMagicLink,
  useStartSocialSignIn,
  WebAuthForm,
} from "@timestate/module-auth/client";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { authDestination } from "@/lib/auth-navigation";
import { authScope } from "@/lib/auth-query";

export function PasswordlessEntry({
  locale,
  mode,
  returnTo,
  legacyRedirect,
  authError,
}: {
  locale: SupportedLocale;
  mode: "sign-in" | "sign-up";
  returnTo?: string | undefined;
  legacyRedirect?: string | undefined;
  authError?: string | undefined;
}) {
  const t = useTranslations("Auth");
  const errors = useTranslations("Errors");
  const [feedback, setFeedback] = useState<string | null>(
    authError
      ? authError === "account_not_linked"
        ? t("accountLinkVerificationNeeded")
        : t("passwordlessError")
      : null,
  );
  const [sent, setSent] = useState(false);
  const scope = authScope(locale);
  const availability = useAuthProviders(scope, { query: {}, params: {}, body: {} });
  const providers = availability.data ?? { google: false, github: false, magicLink: false };
  const failure = (reason: unknown) =>
    reason instanceof ApiFailure
      ? localizeErrorMessage(scope.preferences, reason.code, errors("unexpected"))
      : errors("unexpected");
  const magic = useRequestMagicLink({
    ...scope,
    mutationFeedback: { pending: t("magicLinkPending"), success: t("magicLinkSent"), failure },
  });
  const social = useStartSocialSignIn({
    ...scope,
    mutationFeedback: { pending: t("signInPending"), success: t("signInPending"), failure },
  });
  const destination = authDestination(locale, returnTo, legacyRedirect);
  const creating = mode === "sign-up";
  return (
    <WebAuthForm
      mode={mode}
      locale={locale}
      sectionLabel={t("credentialsSection")}
      title={t(creating ? "signUp" : "signIn")}
      description={t(creating ? "signUpDescription" : "signInDescription")}
      nameLabel={t("name")}
      emailLabel={t("email")}
      submitLabel={t("sendMagicLink")}
      submittingLabel={t("magicLinkPending")}
      footerLabel={t(creating ? "hasAccount" : "noAccount")}
      pending={magic.isPending || social.isPending || availability.isPending}
      feedback={feedback}
      success={sent ? t("magicLinkSent") : null}
      emailAvailable={providers.magicLink}
      emailUnavailable={t("magicLinkUnavailable")}
      providers={providers}
      validation={{ email: t("invalidEmail"), name: t("requiredName") }}
      socialLabels={{
        google: t("googleSignIn"),
        github: t("githubSignIn"),
        googleUnavailable: t("googleUnavailable"),
        githubUnavailable: t("githubUnavailable"),
        emailSeparator: t("emailSeparator"),
      }}
      onSubmit={async (input) => {
        setFeedback(null);
        setSent(false);
        try {
          await magic.mutateAsync({
            query: {},
            params: {},
            body: { ...input, locale, returnTo: destination },
          });
          setSent(true);
        } catch (reason) {
          setFeedback(failure(reason));
        }
      }}
      onProvider={async (provider) => {
        setFeedback(null);
        try {
          const result = await social.mutateAsync({
            query: {},
            params: {},
            body: { provider, locale, returnTo: destination },
          });
          if (result.status !== "success" || !result.data) throw new Error("AUTH_UNAVAILABLE");
          window.location.assign(result.data.url);
        } catch (reason) {
          setFeedback(failure(reason));
        }
      }}
      renderFooterLink={(linkProps) => (
        <Link
          to={creating ? urlRegistry.web.signIn.path : urlRegistry.web.signUp.path}
          params={{ locale }}
          search={{ returnTo, redirect: legacyRedirect }}
          {...linkProps}
        >
          {t(creating ? "signIn" : "signUp")}
        </Link>
      )}
    />
  );
}
