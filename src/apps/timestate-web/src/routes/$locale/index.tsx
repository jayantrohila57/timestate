import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { supportedLocales } from "@timestate/feature-intl";

import { env } from "@/env";

export const Route = createFileRoute("/$locale/")({
  component: HomePage,
});

function HomePage() {
  const t = useTranslations("Common");
  const tAuth = useTranslations("Auth");
  const { locale } = Route.useParams();

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t("appName")}</h1>
      <p className="text-neutral-600">{t("homeTagline")}</p>
      <p className="text-sm text-neutral-500">
        {t("apiOriginLabel")}{" "}
        <code className="rounded bg-neutral-100 px-1">{env.VITE_API_ORIGIN}</code>
      </p>
      <p>
        <Link
          to="/$locale/workspace"
          params={{ locale }}
          search={{}}
          className="inline-flex rounded bg-neutral-900 px-3 py-2 text-sm text-white"
        >
          Get started
        </Link>
      </p>
      <nav className="flex flex-wrap gap-3 text-sm">
        <Link
          to="/$locale/sign-in"
          params={{ locale }}
          search={{ redirect: undefined }}
          className="underline"
        >
          {tAuth("signIn")}
        </Link>
        <Link to="/$locale/sign-up" params={{ locale }} className="underline">
          {tAuth("signUp")}
        </Link>
        <Link to="/$locale/account" params={{ locale }} className="underline">
          {tAuth("accountTitle")}
        </Link>
      </nav>
      <nav className="flex flex-wrap gap-2 text-sm" aria-label={t("languageSwitcher")}>
        {supportedLocales.map((tag) => (
          <Link
            key={tag}
            to="/$locale"
            params={{ locale: tag }}
            className={
              tag === locale
                ? "rounded bg-neutral-900 px-2 py-1 text-white"
                : "rounded bg-neutral-100 px-2 py-1 text-neutral-800 hover:bg-neutral-200"
            }
          >
            {tag}
          </Link>
        ))}
      </nav>
    </div>
  );
}
