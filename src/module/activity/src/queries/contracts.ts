import { defineQueryProcedure } from "@timestate/feature-query-kit";

import { activityInputs, activityListData, activityRecord } from "../schema/activity.schema.js";

export const activityList = defineQueryProcedure(
  "activity",
  "activity/activityList",
  activityInputs.activityList,
  activityListData,
);

export const activityGet = defineQueryProcedure(
  "activity",
  "activity/activityGet",
  activityInputs.activityGet,
  activityRecord,
);
