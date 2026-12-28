import { createFileRoute, Link } from "@tanstack/react-router";

import { PersonalLanguage } from "@timestate/module-auth/client";
import { urlLocales, urlRegistry } from "@timestate/packages-config/url-registry";

export const Route = createFileRoute("/$locale/_authenticated/account/language-region/language/")({
  component: Page,
});
function Page() {
  const { locale } = Route.useParams();
  return (
    <PersonalLanguage
      locale={locale}
      languages={urlLocales.map((language) => (
        <Link
          key={language}
          to={urlRegistry.auth.language.path}
          params={{ locale: language }}
          aria-current={locale === language ? "page" : undefined}
        >
          {new Intl.DisplayNames([locale], { type: "language" }).of(language) ?? language}
        </Link>
      ))}
    />
  );
}
