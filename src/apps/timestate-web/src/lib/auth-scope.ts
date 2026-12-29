import type { QueryScope } from "@timestate/feature-query-kit";

import { parseDeviceDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";

import { env } from "@/env";

export function authScope(locale: SupportedLocale, actorId: string | null = null): QueryScope {
  return {
    actorId,
    preferences: parseDeviceDisplayPreferences(locale),
    config: { apiOrigin: env.VITE_API_ORIGIN },
  };
}
