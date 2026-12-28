import { defineModuleActions } from "@timestate/feature-actions";

export const authActions = defineModuleActions("auth", [
  {
    id: "signup.auth",
    name: "Sign up",
    description: "Public self-registration with default role",
    resource: "auth",
    operation: "signup",
    audit: true,
  },
  {
    id: "signin.auth",
    name: "Sign in",
    description: "Public email/password authentication",
    resource: "auth",
    operation: "signin",
    audit: true,
  },
  {
    id: "session.auth",
    name: "Get session",
    description: "Read request's own session",
    resource: "auth",
    operation: "session",
    audit: false,
    mcp: { enabled: true, name: "auth_session", readOnly: true, rpcPath: ["auth", "session"] },
  },
  {
    id: "signout.auth",
    name: "Sign out",
    description: "Revoke request's own session",
    resource: "auth",
    operation: "signout",
    audit: true,
  },
  {
    id: "stats.auth",
    name: "Auth stats",
    description: "Authenticated auth statistics",
    resource: "auth",
    operation: "stats",
    audit: false,
    mcp: { enabled: true, name: "stats_auth", readOnly: true, rpcPath: ["stats", "auth"] },
  },
]);
