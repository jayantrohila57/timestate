import { defineQueryProcedure } from "@timestate/feature-query-kit";

import {
  personalBrowserAccess,
  personalInputs,
  personalProfile,
  personalSessions,
} from "../schema/auth.personal.schema.js";

export const profile = defineQueryProcedure(
  "auth",
  "auth/profile",
  personalInputs.read,
  personalProfile,
);
export const browserAccess = defineQueryProcedure(
  "auth",
  "auth/browserAccess",
  personalInputs.read,
  personalBrowserAccess,
);
export const personalSessionList = defineQueryProcedure(
  "auth",
  "auth/personalSessions",
  personalInputs.read,
  personalSessions,
);

import {
  connectedAccountList,
  deviceAuthorizationList,
  mcpOverviewRecord,
} from "../schema/auth.security.schema.js";

export type {
  ConnectedAccountRecord,
  DeviceAuthorizationRecord,
  McpOverviewRecord,
} from "../schema/auth.security.schema.js";
export const connectedAccounts = defineQueryProcedure(
  "auth",
  "auth/connectedAccounts",
  personalInputs.read,
  connectedAccountList,
);
export const deviceAuthorizations = defineQueryProcedure(
  "auth",
  "auth/deviceAuthorizations",
  personalInputs.read,
  deviceAuthorizationList,
);

export const mcpOverview = defineQueryProcedure(
  "auth",
  "auth/mcpOverview",
  personalInputs.read,
  mcpOverviewRecord,
);
