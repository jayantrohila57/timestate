import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

let authClient: ReturnType<typeof createAuthClient> | undefined;

/** Browser Better Auth client (`/api/auth`). */
export function getAuthClient() {
  authClient ??= createAuthClient({
    plugins: [adminClient()],
  });
  return authClient;
}
