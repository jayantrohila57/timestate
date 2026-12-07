import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { defaultDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";
import { bankCreateBodySchema } from "@timestate/module-bank/schemas";
import { useState } from "react";
import { useTranslations } from "use-intl";
import type { SessionUser } from "@/lib/auth-api";
import { authSessionQueryOptions } from "@/lib/auth-query";
import { bankQueryKey, createBank } from "@/lib/bank-api";
import { BankApiError } from "@/lib/envelope-feedback";
import type { RouterContext } from "@/router-context";

export const Route = createFileRoute("/$locale/banks/new")({
  beforeLoad: async ({ context, params }) => {
    const { queryClient } = context as RouterContext;
    const locale = params.locale as SupportedLocale;
    const session = await queryClient.fetchQuery(authSessionQueryOptions(locale));
    if (session === null) {
      throw redirect({
        to: "/$locale/sign-in",
        params: { locale: params.locale },
        search: { redirect: `/${params.locale}/banks/new` },
      });
    }
    return { session };
  },
  component: BankCreatePage,
});

function BankCreatePage() {
  const t = useTranslations("Bank");
  const tErrors = useTranslations("Errors");
  const { locale } = Route.useParams();
  const supportedLocale = locale as SupportedLocale;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const preferences = defaultDisplayPreferences(supportedLocale);
  const { session } = Route.useRouteContext() as { session: SessionUser };
  const sessionQuery = useQuery(authSessionQueryOptions(supportedLocale));

  const [name, setName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const canCreate = session.roles.includes("admin");

  const createMutation = useMutation({
    mutationFn: (body: { name: string }) => createBank(preferences, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: bankQueryKey(supportedLocale, session.id),
      });
      void navigate({ to: "/$locale/banks", params: { locale } });
    },
    onError: (error) => {
      if (!(error instanceof BankApiError)) {
        setFormError(t("createError"));
        return;
      }
      if (error.code === "FORBIDDEN") {
        setFormError(tErrors("forbidden"));
        return;
      }
      if (error.code === "UNAUTHORIZED") {
        setFormError(tErrors("unauthorized"));
        return;
      }
      if (error.code === "VALIDATION_ERROR" && error.details && typeof error.details === "object") {
        const details = error.details as { field?: string; key?: string };
        if (details.field === "name" || details.key === "bankNameRequired") {
          setFieldErrors({ name: t("validation.bankNameRequired") });
          return;
        }
      }
      setFormError(error.message);
    },
  });

  if (!sessionQuery.isSuccess) {
    return (
      <p className="text-sm text-neutral-500" role="status">
        {t("loading")}
      </p>
    );
  }

  if (!canCreate) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <p>{tErrors("forbidden")}</p>
        <Link to="/$locale/banks" params={{ locale }} className="mt-2 inline-block underline">
          {t("backToList")}
        </Link>
      </div>
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const parsed = bankCreateBodySchema.safeParse({ name });
    if (!parsed.success) {
      const next: { name?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.message === "bankNameRequired") {
          next.name = t("validation.bankNameRequired");
        }
      }
      setFieldErrors(next);
      return;
    }

    createMutation.mutate({ name: parsed.data.name });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-neutral-200 p-4">
      {formError ? (
        <p className="text-sm text-red-700" role="alert">
          {formError}
        </p>
      ) : null}
      <div className="space-y-1">
        <label htmlFor="bank-name" className="text-sm font-medium text-neutral-800">
          {t("fieldName")}
        </label>
        <input
          id="bank-name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          aria-invalid={fieldErrors.name ? true : undefined}
        />
        {fieldErrors.name ? <p className="text-xs text-red-600">{fieldErrors.name}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="rounded bg-neutral-900 px-4 py-2 text-sm text-white hover:bg-neutral-800 disabled:opacity-60"
        >
          {createMutation.isPending ? t("creating") : t("submitCreate")}
        </button>
        <Link
          to="/$locale/banks"
          params={{ locale }}
          className="rounded px-4 py-2 text-sm text-neutral-700 underline"
        >
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
