import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { type SessionUser, useAuthSignOut, WebAccountPanel } from "@timestate/module-auth/client";

import {
  authScope,
  authSessionQueryKey,
  authSessionQueryOptions,
  clearAuthCache,
} from "@/lib/auth-query";

export const Route = createFileRoute("/$locale/account")({
  beforeLoad: async ({ context, params }) => {
    const { queryClient } = context as RouterContext;
    const locale = params.locale as SupportedLocale;
    const session = await queryClient.fetchQuery(authSessionQueryOptions(locale));
    if (session === null) {
      throw redirect({
        to: "/$locale/sign-in",
        params: { locale: params.locale },
        search: { redirect: `/${params.locale}/account` },
      });
    }
    return { session };
  },
  component: AccountPage,
});

function AccountPage() {
  const t = useTranslations("Auth");
  const { locale } = Route.useParams();
  const { session } = Route.useRouteContext() as { session: SessionUser };
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const supportedLocale = locale as SupportedLocale;
  const scope = authScope(supportedLocale);
  const mutation = useAuthSignOut(scope);

  function signOut() {
    mutation.mutate(
      { query: {}, params: {}, body: {} },
      {
        onSuccess: async () => {
          await clearAuthCache(queryClient, scope);
          queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
          await navigate({
            to: "/$locale/sign-in",
            params: { locale },
            search: { redirect: undefined },
          });
        },
      },
    );
  }
  return (
    <WebAccountPanel
      title={t("accountTitle")}
      signedInAs={t("signedInAs", { userId: session.id })}
      roles={session.roles}
      signOutLabel={t("signOut")}
      pending={mutation.isPending}
      onSignOut={signOut}
      renderHomeLink={(className) => (
        <Link to="/$locale" params={{ locale }} className={className}>
          Home
        </Link>
      )}
    />
  );
}
