import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { activityInputs, activityListData, activityRecord } from "../schema/audit.schema.js";

export const auditList = defineQueryProcedure(
  "audit",
  "activity/auditList",
  activityInputs.auditList,
  activityListData,
);

export const auditGet = defineQueryProcedure(
  "audit",
  "activity/auditGet",
  activityInputs.auditGet,
  activityRecord,
);
