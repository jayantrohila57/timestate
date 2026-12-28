import type { SupportedLocale } from "@timestate/feature-intl";

import { createFileRoute } from "@tanstack/react-router";

import { getMessages } from "@timestate/feature-intl";
import { PersonalPassword, useChangePersonalPassword } from "@timestate/module-auth/client";

import { authScope } from "@/lib/auth-scope";

export const Route = createFileRoute("/$locale/_authenticated/account/security/password/")({
  component: Page,
});
function Page() {
  const { locale } = Route.useParams(),
    { session } = Route.useRouteContext();
  const labels = getMessages(locale).AuthSections;
  const mutation = useChangePersonalPassword({
    ...authScope(locale as SupportedLocale, session.id),
    mutationFeedback: {
      pending: labels.changePassword,
      success: labels.passwordChanged,
      failure: (reason) =>
        reason instanceof Error ? reason.message : "Unable to change password.",
    },
  });

  return (
    <PersonalPassword
      locale={locale}
      pending={mutation.isPending}
      onSave={async (body) => {
        try {
          await mutation.mutateAsync({ query: {}, params: {}, body });
        } finally {
          mutation.reset();
        }
      }}
    />
  );
}
