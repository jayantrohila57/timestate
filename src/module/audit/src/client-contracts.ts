import { defineProcedure } from "@timestate/feature-query-kit";
import { activityInputs, activityListData, activityRecord } from "./schema/audit.schema.js";
export const auditList = defineProcedure(
  "audit",
  "activity/auditList",
  activityInputs.auditList,
  activityListData,
);
export const auditGet = defineProcedure(
  "audit",
  "activity/auditGet",
  activityInputs.auditGet,
  activityRecord,
);
