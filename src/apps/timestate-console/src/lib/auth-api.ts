import type { TimestateResponse } from "@timestate/packages-errors";
import { consoleApiPreferences } from "@/lib/console-intl";
import { timestateRpcCall } from "@/lib/timestate-client";

export type SessionUser = {
  readonly id: string;
  readonly roles: readonly string[];
};

export type AuthCredentials = {
  readonly email: string;
  readonly password: string;
};

export async function fetchAuthSession(): Promise<SessionUser | null> {
  const envelope = await timestateRpcCall<SessionUser | null>(
    "auth/session",
    { body: {} },
    consoleApiPreferences,
  );
  if (envelope.status !== "success") {
    return null;
  }
  return envelope.data;
}

export async function signIn(input: AuthCredentials): Promise<TimestateResponse<null>> {
  return timestateRpcCall<null>("auth/signIn", { body: input }, consoleApiPreferences);
}

export async function signOut(): Promise<TimestateResponse<null>> {
  return timestateRpcCall<null>("auth/signOut", { body: {} }, consoleApiPreferences);
}
