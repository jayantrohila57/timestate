import { ApiFailure } from "@timestate/feature-query-kit";
import { type SessionUser, session } from "@timestate/module-auth/client";

import { authScope } from "@/lib/auth-scope";

export type { SessionUser } from "@timestate/module-auth/client";

export async function fetchAuthSession(signal?: AbortSignal): Promise<SessionUser | null> {
  try {
    return await session.call(authScope(), { query: {}, params: {}, body: {} }, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    // Anonymous sessions normally return success(null); do not hide server or network failures.
    if (error instanceof ApiFailure && error.code === "UNAUTHORIZED") return null;
    throw error;
  }
}
