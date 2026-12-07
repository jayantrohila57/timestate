import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import type { SupportedLocale } from "@timestate/feature-intl";
import { useTranslations } from "use-intl";
import { type SessionUser, signOut } from "@/lib/auth-api";
import { authSessionQueryKey, authSessionQueryOptions } from "@/lib/auth-query";
import type { RouterContext } from "@/router-context";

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

  const signOutMutation = useMutation({
    mutationFn: () => signOut(supportedLocale),
    onSuccess: async () => {
      queryClient.setQueryData(authSessionQueryKey(supportedLocale), null);
      await navigate({
        to: "/$locale/sign-in",
        params: { locale },
        search: { redirect: undefined },
      });
    },
  });

  return (
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-semibold">{t("accountTitle")}</h1>
      <p className="text-neutral-700">{t("signedInAs", { userId: session.id })}</p>
      <p className="text-sm text-neutral-500">roles: {session.roles.join(", ")}</p>
      <button
        type="button"
        className="rounded bg-neutral-900 px-3 py-2 text-sm text-white"
        onClick={() => signOutMutation.mutate()}
        disabled={signOutMutation.isPending}
      >
        {t("signOut")}
      </button>
      <p className="text-sm">
        <Link to="/$locale" params={{ locale }} className="underline">
          Home
        </Link>
      </p>
    </div>
  );
}
