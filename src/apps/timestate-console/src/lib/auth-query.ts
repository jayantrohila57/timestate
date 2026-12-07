import { queryOptions } from "@tanstack/react-query";
import { fetchAuthSession, type SessionUser } from "@/lib/auth-api";

export const authSessionQueryKey = ["auth", "session"] as const;

export function authSessionQueryOptions() {
  return queryOptions({
    queryKey: authSessionQueryKey,
    queryFn: (): Promise<SessionUser | null> => fetchAuthSession(),
    staleTime: 30_000,
  });
}
