import { queryOptions } from "@tanstack/react-query";

import { session } from "@timestate/module-auth/client";

import { fetchAuthSession } from "@/lib/auth-api";
import { authScope } from "@/lib/auth-scope";

export { clearAuthCache } from "@timestate/module-auth/client";

export { authScope } from "@/lib/auth-scope";

const input = { query: {}, params: {}, body: {} };
export const authSessionQueryKey = session.key(authScope(), input);

export function authSessionQueryOptions() {
  return queryOptions({
    queryKey: authSessionQueryKey,
    queryFn: ({ signal }) => fetchAuthSession(signal),
    staleTime: 30_000,
    retry: false,
  });
}
