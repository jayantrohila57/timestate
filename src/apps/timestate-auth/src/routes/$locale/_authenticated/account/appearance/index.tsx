import { createFileRoute, Link } from "@tanstack/react-router";

import { useShellTheme } from "@timestate/feature-shell-kit";
import { PersonalAppearance } from "@timestate/module-auth/client";
import { urlLocales } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/account/appearance/")({
  component: AppearancePage,
});

function AppearancePage() {
  const { locale } = Route.useParams();
  const { theme, setTheme } = useShellTheme();
  return (
    <PersonalAppearance
      locale={locale}
      theme={theme}
      setTheme={setTheme}
      languages={urlLocales.map((language) => (
        <Link
          key={language}
          to="/$locale/account/appearance"
          params={{ locale: language }}
          aria-current={locale === language ? "page" : undefined}
        >
          {new Intl.DisplayNames([locale], { type: "language" }).of(language) ?? language}
        </Link>
      ))}
    />
  );
}
