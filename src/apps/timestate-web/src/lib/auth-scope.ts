import type { QueryScope } from "@timestate/feature-query-kit";

import { defaultDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";

import { env } from "@/env";

export function authScope(locale: SupportedLocale, actorId: string | null = null): QueryScope {
  return {
    actorId,
    preferences: defaultDisplayPreferences(locale),
    config: { apiOrigin: env.VITE_API_ORIGIN },
  };
}
