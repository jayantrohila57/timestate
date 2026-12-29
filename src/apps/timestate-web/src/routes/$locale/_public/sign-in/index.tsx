import type { SupportedLocale } from "@timestate/feature-intl";
import type { RouterContext } from "@/router-context";

import { createFileRoute, redirect as routeRedirect } from "@tanstack/react-router";
import { z } from "zod";

import { authDestinationPath } from "@/lib/auth-navigation";
import { authSessionQueryOptions } from "@/lib/auth-query";
import { PasswordlessEntry } from "@/lib/passwordless-entry";

const searchSchema = z.object({
  redirect: z.string().optional(),
  returnTo: z.string().optional(),
  authError: z.coerce.string().optional(),
  error: z.string().optional(),
});
export const Route = createFileRoute("/$locale/_public/sign-in/")({
  validateSearch: searchSchema,
  beforeLoad: async ({ context, params, search }) => {
    const session = await (context as RouterContext).queryClient.fetchQuery(
      authSessionQueryOptions(params.locale as SupportedLocale),
    );
    if (session)
      throw routeRedirect({
        href: authDestinationPath(params.locale, search.returnTo, search.redirect),
      });
  },
  component: EntryPage,
});
function EntryPage() {
  const { locale } = Route.useParams();
  const { redirect, returnTo, authError, error } = Route.useSearch();
  return (
    <PasswordlessEntry
      locale={locale as SupportedLocale}
      mode="sign-in"
      returnTo={returnTo}
      legacyRedirect={redirect}
      authError={error ?? authError}
    />
  );
}
