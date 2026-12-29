export type { CreateTimestateAuthOptions } from "./types/auth.types.js";

export { createLocalMagicLinkSender, createResendMagicLinkSender } from "./core/auth.mail.js";
export {
  mcpAuthChallenge,
  mcpResource,
  mcpScopes,
  oauthProviderAuthServerMetadata,
  protectMcpBearer,
  verifyOAuthQueryParams,
} from "./core/auth.mcp-oauth.js";
export { createAuthNodeHandler } from "./core/auth.node.js";
export { BETTER_AUTH_DEFAULT_ROLE, parseBetterAuthRoles } from "./core/auth.roles.js";
export { createTimestateAuth, type TimestateAuth } from "./core/auth.server.js";
export { resolveRpcUser, toPermissionSubject } from "./core/auth.session.js";
export { BETTER_AUTH_ROUTE_PREFIX } from "./schema/auth.constants.js";
export { betterAuthSecretSchema, betterAuthUrlSchema } from "./schema/auth.env.js";
