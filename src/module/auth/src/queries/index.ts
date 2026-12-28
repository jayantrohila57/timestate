import type { QueryClient } from "@tanstack/react-query";
import type { QueryScope } from "@timestate/feature-query-kit";

import { useQuery } from "@tanstack/react-query";

import { session } from "./contracts.js";

export const sessionQueryOptions = session.query;

/** Do not carry a user's data or stale session into a different account. */
export async function clearAuthCache(client: QueryClient, scope: QueryScope) {
  const origin = scope.config?.apiOrigin ?? "";
  const filter = {
    predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
      queryKey[0] === "timestate" &&
      queryKey[1] === origin &&
      (typeof queryKey[2] === "string" || queryKey[3] === "auth"),
  };
  await client.cancelQueries(filter);
  client.removeQueries(filter);
}

/** Only local relative paths, never a different origin or a protocol-relative URL. */
export function localAuthRedirect(path: string | undefined, origin: string, prefix = "/") {
  if (!path?.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  const url = new URL(path, origin);
  return url.origin === origin && url.pathname.startsWith(prefix) ? path : null;
}

export * from "./contracts.js";

export const callAuthSession = session.callEnvelope;
export const useAuthSession = (...args: Parameters<typeof session.query>) =>
  useQuery(session.query(...args));

export * from "./auth.stats.query.js";
export * from "./personal.contracts.js";

import { personalSessionList, profile } from "./personal.contracts.js";

export const usePersonalProfile = (...args: Parameters<typeof profile.query>) =>
  useQuery(profile.query(...args));
export const usePersonalSessions = (...args: Parameters<typeof personalSessionList.query>) =>
  useQuery(personalSessionList.query(...args));
