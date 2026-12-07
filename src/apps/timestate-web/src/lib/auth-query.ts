import { queryOptions } from "@tanstack/react-query";
import type { SupportedLocale } from "@timestate/feature-intl";
import { fetchAuthSession, type SessionUser } from "@/lib/auth-api";

export const authSessionQueryKey = (locale: SupportedLocale) =>
  ["auth", "session", locale] as const;

export function authSessionQueryOptions(locale: SupportedLocale) {
  return queryOptions({
    queryKey: authSessionQueryKey(locale),
    queryFn: (): Promise<SessionUser | null> => fetchAuthSession(locale),
    staleTime: 30_000,
  });
}
