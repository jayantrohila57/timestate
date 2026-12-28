import type { TimestateAuth } from "./auth.server.js";

import { toNodeHandler } from "better-auth/node";

export function createAuthNodeHandler(auth: TimestateAuth) {
  return toNodeHandler(auth);
}
