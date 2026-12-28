import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useTranslations } from "use-intl";

import { PublicHomeActions } from "@timestate/feature-shell-kit";
import { urlLocales, urlRegistry } from "@timestate/packages-config/url-registry";
import { Button } from "@timestate/packages-ui/components/button";

import { authSessionQueryOptions } from "@/lib/auth-query";

export const Route = createFileRoute("/$locale/_public/")({
  beforeLoad: async ({ context, params }) => {
    const session = await (context as RouterContext).queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (session)
      throw redirect({
        to: urlRegistry.web.overview.path,
        params: { locale: params.locale },
        replace: true,
      });
  },
  component: HomePage,
});
function HomePage() {
  const { locale } = Route.useParams();
  const t = useTranslations("Web");
  const auth = useTranslations("Auth");
  return (
    <PublicHomeActions
      primaryAction={
        <Button render={<Link to={urlRegistry.web.signIn.path} params={{ locale }} search={{}} />}>
          {t("getStarted")}
        </Button>
      }
      navigation={
        <Link to={urlRegistry.web.signUp.path} params={{ locale }} search={{}}>
          {auth("signUp")}
        </Link>
      }
      localeNavigation={urlLocales.map((tag) => (
        <Link
          key={tag}
          to={urlRegistry.web.localeRoot.path}
          params={{ locale: tag }}
          aria-current={tag === locale ? "page" : undefined}
        >
          {tag}
        </Link>
      ))}
    />
  );
}
