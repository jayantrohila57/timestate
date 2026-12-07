import { defaultDisplayPreferences, type SupportedLocale } from "@timestate/feature-intl";
import type { TimestateResponse } from "@timestate/packages-errors";
import { timestateRpcCall } from "@/lib/timestate-client";

export type SessionUser = {
  readonly id: string;
  readonly roles: readonly string[];
};

export type AuthCredentials = {
  readonly email: string;
  readonly password: string;
};

export type SignUpInput = AuthCredentials & {
  readonly name: string;
};

export async function fetchAuthSession(locale: SupportedLocale): Promise<SessionUser | null> {
  const envelope = await timestateRpcCall<SessionUser | null>(
    "auth/session",
    { body: {} },
    defaultDisplayPreferences(locale),
  );
  if (envelope.status !== "success") {
    return null;
  }
  return envelope.data;
}

export async function signUp(
  locale: SupportedLocale,
  input: SignUpInput,
): Promise<TimestateResponse<null>> {
  return timestateRpcCall<null>("auth/signUp", { body: input }, defaultDisplayPreferences(locale));
}

export async function signIn(
  locale: SupportedLocale,
  input: AuthCredentials,
): Promise<TimestateResponse<null>> {
  return timestateRpcCall<null>("auth/signIn", { body: input }, defaultDisplayPreferences(locale));
}

export async function signOut(locale: SupportedLocale): Promise<TimestateResponse<null>> {
  return timestateRpcCall<null>("auth/signOut", { body: {} }, defaultDisplayPreferences(locale));
}
