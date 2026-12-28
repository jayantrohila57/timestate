import type { QueryScope } from "@timestate/feature-query-kit";

import { env } from "@/env";
import { consoleApiPreferences } from "@/lib/console-intl";

export function authScope(actorId: string | null = null): QueryScope {
  return {
    actorId,
    preferences: consoleApiPreferences,
    config: { apiOrigin: env.VITE_API_ORIGIN },
  };
}
