import type { QueryClient } from "@tanstack/react-query";
import type { QueryScope } from "@timestate/feature-query-kit";

import { useQuery } from "@tanstack/react-query";

import { authProviders, session } from "./contracts.js";

export const sessionQueryOptions = session.query;
export const useAuthProviders = (...args: Parameters<typeof authProviders.query>) =>
  useQuery(authProviders.query(...args));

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

import {
  browserAccess,
  connectedAccounts,
  deviceAuthorizations,
  mcpOverview,
  personalSessionList,
  profile,
} from "./personal.contracts.js";

export const usePersonalProfile = (...args: Parameters<typeof profile.query>) =>
  useQuery(profile.query(...args));
/** Actor-scoped profile identity for account chrome; never reuse another actor's data. */
export function useAccountMenuIdentity(scope: QueryScope, enabled = true) {
  const query = usePersonalProfile(
    scope,
    { query: {}, params: {}, body: {} },
    {
      enabled: Boolean(scope.actorId) && enabled,
      staleTime: 30_000,
    },
  );
  const record = query.data;
  if (!(enabled && record) || record.id !== scope.actorId) return undefined;
  const name = record.name.trim();
  return name && name !== record.email ? { name, subtitle: record.email } : { name: record.email };
}

export const usePersonalSessions = (...args: Parameters<typeof personalSessionList.query>) =>
  useQuery(personalSessionList.query(...args));

export * from "./ai.contracts.js";

import { aiPreference, aiUsage } from "./ai.contracts.js";

export const useAiPreference = (...args: Parameters<typeof aiPreference.query>) =>
  useQuery(aiPreference.query(...args));
export const useAiUsage = (...args: Parameters<typeof aiUsage.query>) =>
  useQuery(aiUsage.query(...args));

export const useConnectedAccounts = (...args: Parameters<typeof connectedAccounts.query>) =>
  useQuery(connectedAccounts.query(...args));
export const useDeviceAuthorizations = (...args: Parameters<typeof deviceAuthorizations.query>) =>
  useQuery(deviceAuthorizations.query(...args));

export const useMcpOverview = (...args: Parameters<typeof mcpOverview.query>) =>
  useQuery(mcpOverview.query(...args));

export * from "./privacy.contracts.js";

export const usePersonalBrowserAccess = (...args: Parameters<typeof browserAccess.query>) =>
  useQuery(browserAccess.query(...args));

export * from "./deletion.contracts.js";
