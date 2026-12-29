import type { IncomingHttpHeaders } from "node:http";
import type { PermissionSubject } from "@timestate/feature-permissions";
import type { RpcUser } from "@timestate/packages-rpc";
import type { UserWithRole } from "better-auth/plugins/admin";
import type { TimestateAuth } from "./auth.server.js";

import { fromNodeHeaders } from "better-auth/node";

import { alphaAccountAllowed } from "./auth.alpha.js";
import { parseBetterAuthRoles } from "./auth.roles.js";

export async function resolveRpcUser(
  auth: TimestateAuth,
  headers: IncomingHttpHeaders,
  alphaTestEmail?: string,
): Promise<RpcUser | null> {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(headers),
  });
  if (session?.user === undefined) {
    return null;
  }

  const user = session.user as UserWithRole;
  if (
    user.banned === true ||
    !alphaAccountAllowed(alphaTestEmail, user.email, user.emailVerified)
  ) {
    return null;
  }

  return {
    id: user.id,
    roles: parseBetterAuthRoles(user.role),
  };
}

/** `RpcUser` matches {@link PermissionSubject}; use for explicit typing at policy boundaries. */
export function toPermissionSubject(user: RpcUser | null): PermissionSubject | null {
  return user;
}
