import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { supportedLocales } from "@timestate/feature-intl";
import { PublicHomeFrame } from "@timestate/feature-shell-kit";
import { urlRegistry } from "@timestate/packages-config/url-registry";

import { libraryHref } from "@/lib/auth-navigation";

export const Route = createFileRoute("/$locale/_public/")({
  component: HomePage,
});

function HomePage() {
  const { locale } = Route.useParams();
  const t = useTranslations("Common");
  const auth = useTranslations("Auth");
  const web = useTranslations("Web");
  return (
    <PublicHomeFrame
      title={t("appName")}
      description={web("homeDescription")}
      primaryAction={<a href={libraryHref(locale)}>{web("getStarted")}</a>}
      navigation={
        <>
          <Link
            to={urlRegistry.auth.signIn.path}
            params={{ locale }}
            search={{ redirect: undefined }}
          >
            {auth("signIn")}
          </Link>
          <Link to={urlRegistry.auth.signUp.path} params={{ locale }}>
            {auth("signUp")}
          </Link>
          <Link to={urlRegistry.auth.account.path} params={{ locale }}>
            {auth("accountTitle")}
          </Link>
        </>
      }
      localeNavigation={supportedLocales.map((tag) => (
        <Link
          key={tag}
          to={urlRegistry.auth.localeRoot.path}
          params={{ locale: tag }}
          aria-current={tag === locale ? "page" : undefined}
        >
          {tag}
        </Link>
      ))}
    />
  );
}
