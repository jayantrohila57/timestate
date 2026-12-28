import { defineProcedure } from "@timestate/feature-query-kit";
import { activityInputs, activityListData, activityRecord } from "./schema/activity.schema.js";
export const activityList = defineProcedure(
  "activity",
  "activity/activityList",
  activityInputs.activityList,
  activityListData,
);
export const activityGet = defineProcedure(
  "activity",
  "activity/activityGet",
  activityInputs.activityGet,
  activityRecord,
);
