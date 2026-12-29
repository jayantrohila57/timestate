import type { TimestateAuth } from "@timestate/feature-auth";

import { failed, success, type TimestateResponse } from "@timestate/packages-errors";

export function createPersonalService(auth: TimestateAuth) {
  const headers = (values: Readonly<Record<string, string>>) => new Headers(Object.entries(values));
  async function profile(values: Readonly<Record<string, string>>) {
    const session = await auth.api.getSession({ headers: headers(values) });
    if (!session) return failed("Authentication required", { code: "UNAUTHORIZED" });
    const { user } = session;
    return success({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
    });
  }
  async function sessions(values: Readonly<Record<string, string>>) {
    const current = await auth.api.getSession({ headers: headers(values) });
    if (!current) return failed("Authentication required", { code: "UNAUTHORIZED" });
    const sessions = await auth.api.listSessions({ headers: headers(values) });
    return success(
      sessions
        .filter((item) => item.userId === current.user.id)
        .map((item) => ({
          id: item.id,
          current: item.id === current.session.id,
          userAgent: item.userAgent ?? null,
          ipAddress: item.ipAddress ?? null,
          createdAt: item.createdAt.toISOString(),
          updatedAt: item.updatedAt.toISOString(),
          expiresAt: item.expiresAt.toISOString(),
        })),
    );
  }
  async function browserAccess(values: Readonly<Record<string, string>>) {
    const result = await sessions(values);
    if (result.status !== "success" || !result.data)
      return failed(result.message, { code: result.error?.code ?? "FAILED" });
    return success({
      sessionCount: result.data.length,
      otherSessionCount: result.data.filter((session) => !session.current).length,
      physicalDeviceRegistrationAvailable: false as const,
    });
  }
  async function revoke(
    values: Readonly<Record<string, string>>,
    id: string,
    revokeToken: (token: string) => Promise<TimestateResponse<null>>,
  ) {
    const current = await auth.api.getSession({ headers: headers(values) });
    if (!current) return failed("Authentication required", { code: "UNAUTHORIZED" });
    if (id === current.session.id)
      return failed("Use sign out for the current session", { code: "VALIDATION_FAILED" });
    const session = (await auth.api.listSessions({ headers: headers(values) })).find(
      (s) => s.id === id && s.userId === current.user.id,
    );
    if (!session) return failed("Session not found", { code: "NOT_FOUND" });
    return revokeToken(session.token);
  }
  return { profile, sessions, browserAccess, revoke };
}
