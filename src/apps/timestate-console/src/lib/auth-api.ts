import {
  type AuthCredentials,
  type SessionUser,
  session,
  signIn as signInProcedure,
  signOut as signOutProcedure,
} from "@timestate/module-auth/client";

import { authScope } from "@/lib/auth-scope";

export type { AuthCredentials, SessionUser } from "@timestate/module-auth/client";

export async function fetchAuthSession(signal?: AbortSignal): Promise<SessionUser | null> {
  try {
    return await session.call(authScope(), { query: {}, params: {}, body: {} }, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    return null;
  }
}

export function signIn(input: AuthCredentials) {
  return signInProcedure.callEnvelope(authScope(), { query: {}, params: {}, body: input });
}
export function signOut() {
  return signOutProcedure.callEnvelope(authScope(), { query: {}, params: {}, body: {} });
}
