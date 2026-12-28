import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { getMessages } from "@timestate/feature-intl";
import { RouteStateView } from "@timestate/feature-shell-kit";
import { useAuthSignOut } from "@timestate/module-auth/client";

import { authScope, authSessionQueryKey, clearAuthCache } from "@/lib/auth-query";
import { consoleSignedOutUrl } from "@/lib/console-auth-redirect";
import { consoleApiPreferences } from "@/lib/console-intl";

export const Route = createFileRoute("/forbidden/")({ component: ForbiddenPage });

function ForbiddenPage() {
  const t = useTranslations("Console");
  const shell = useTranslations("Shell");
  const locale = consoleApiPreferences.locale;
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
          window.location.replace(consoleSignedOutUrl());
        },
      },
    );
  }
  return (
    <RouteStateView
      kind="forbidden"
      copy={getMessages(locale).RouteStates}
      locale={locale}
      direction={locale === "ur-IN" ? "rtl" : "ltr"}
      action={{ label: shell("signOut"), pending: signOutMutation.isPending, onPress: signOut }}
      home={{ href: consoleSignedOutUrl(), label: t("backToSignIn") }}
    />
  );
}
