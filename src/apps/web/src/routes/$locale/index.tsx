import { createFileRoute, Link } from "@tanstack/react-router";
import { supportedLocales } from "@timestate/feature-intl";
import { useTranslations } from "use-intl";
import { env } from "@/env";

export const Route = createFileRoute("/$locale/")({
  component: HomePage,
});

function HomePage() {
  const t = useTranslations("Common");
  const { locale } = Route.useParams();

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-3xl font-semibold tracking-tight">{t("appName")}</h1>
      <p className="text-neutral-600">{t("homeTagline")}</p>
      <p className="text-sm text-neutral-500">
        {t("apiOriginLabel")}{" "}
        <code className="rounded bg-neutral-100 px-1">{env.VITE_API_ORIGIN}</code>
      </p>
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
