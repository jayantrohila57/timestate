import type { SupportedLocale } from "@timestate/feature-intl";

import { queryOptions } from "@tanstack/react-query";

import { session } from "@timestate/module-auth/client";

import { fetchAuthSession } from "@/lib/auth-api";
import { authScope } from "@/lib/auth-scope";

export { clearAuthCache } from "@timestate/module-auth/client";

export { authScope } from "@/lib/auth-scope";

const input = { query: {}, params: {}, body: {} };
export const authSessionQueryKey = (locale: SupportedLocale) =>
  session.key(authScope(locale), input);

export function authSessionQueryOptions(locale: SupportedLocale) {
  return queryOptions({
    queryKey: authSessionQueryKey(locale),
    queryFn: ({ signal }) => fetchAuthSession(locale, signal),
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: false,
  });
}
