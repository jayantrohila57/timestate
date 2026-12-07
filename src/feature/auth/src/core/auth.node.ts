import { toNodeHandler } from "better-auth/node";
import type { TimestateAuth } from "./auth.server.js";

export function createAuthNodeHandler(auth: TimestateAuth) {
  return toNodeHandler(auth);
}
