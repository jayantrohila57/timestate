import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import type { SupportedLocale } from "@timestate/feature-intl";
import { useTranslations } from "use-intl";
import { FixtureActorSwitcher } from "@/components/bank/fixture-actor-switcher";
import { authSessionQueryKey } from "@/lib/auth-query";
import { bankFixtureModeEnabled } from "@/lib/bank-fixture-mode";

export const Route = createFileRoute("/$locale/banks")({
  component: BanksLayout,
});

function BanksLayout() {
  const t = useTranslations("Bank");
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const queryClient = useQueryClient();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <Link
          to="/$locale/banks/new"
          params={{ locale }}
          className="rounded bg-neutral-900 px-3 py-1.5 text-sm text-white hover:bg-neutral-800"
        >
          {t("createLink")}
        </Link>
      </div>
      {bankFixtureModeEnabled ? (
        <FixtureActorSwitcher
          onChange={() => {
            void queryClient.invalidateQueries({ queryKey: ["banks"] });
            void queryClient.invalidateQueries({ queryKey: authSessionQueryKey(supportedLocale) });
          }}
        />
      ) : null}
      <Outlet />
    </div>
  );
}
