import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { defaultDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";
import { useTranslations } from "use-intl";
import { authSessionQueryOptions } from "@/lib/auth-query";
import { bankQueryKey, fetchBankList } from "@/lib/bank-api";
import { BankApiError } from "@/lib/envelope-feedback";

export const Route = createFileRoute("/$locale/banks/")({
  component: BankListPage,
});

function BankListPage() {
  const t = useTranslations("Bank");
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const preferences = defaultDisplayPreferences(supportedLocale);
  const sessionQuery = useQuery(authSessionQueryOptions(supportedLocale));

  const listQuery = useQuery({
    queryKey: bankQueryKey(supportedLocale, sessionQuery.data?.id ?? null),
    queryFn: () => fetchBankList(preferences),
    enabled: sessionQuery.isSuccess,
  });

  if (listQuery.isPending) {
    return (
      <p className="text-sm text-neutral-500" role="status">
        {t("loading")}
      </p>
    );
  }

  if (listQuery.isError) {
    const message =
      listQuery.error instanceof BankApiError ? listQuery.error.message : t("loadError");
    return (
      <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
        <p>{message}</p>
        <button
          type="button"
          className="underline"
          onClick={() => {
            void listQuery.refetch();
          }}
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  const items = listQuery.data ?? [];

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600">
        <p>{t("empty")}</p>
        <Link
          to="/$locale/banks/new"
          params={{ locale }}
          className="mt-2 inline-block text-neutral-900 underline"
        >
          {t("emptyCta")}
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
      {items.map((bank) => (
        <li key={bank.id} className="px-4 py-3 text-sm font-medium text-neutral-900">
          {bank.name}
        </li>
      ))}
    </ul>
  );
}
