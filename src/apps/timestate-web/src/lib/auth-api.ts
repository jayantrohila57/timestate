import type { SupportedLocale } from "@timestate/feature-intl";

import {
  type AuthCredentials,
  type SessionUser,
  type SignUpInput,
  session,
  signIn as signInProcedure,
  signOut as signOutProcedure,
  signUp as signUpProcedure,
} from "@timestate/module-auth/client";

import { authScope } from "@/lib/auth-scope";

export type { AuthCredentials, SessionUser, SignUpInput } from "@timestate/module-auth/client";

/** Kept as a mockable boundary for route guards. */
export async function fetchAuthSession(
  locale: SupportedLocale,
  signal?: AbortSignal,
): Promise<SessionUser | null> {
  try {
    return await session.call(authScope(locale), { query: {}, params: {}, body: {} }, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    return null;
  }
}

export function signUp(locale: SupportedLocale, input: SignUpInput) {
  return signUpProcedure.callEnvelope(authScope(locale), { query: {}, params: {}, body: input });
}
export function signIn(locale: SupportedLocale, input: AuthCredentials) {
  return signInProcedure.callEnvelope(authScope(locale), { query: {}, params: {}, body: input });
}
export function signOut(locale: SupportedLocale) {
  return signOutProcedure.callEnvelope(authScope(locale), { query: {}, params: {}, body: {} });
}
