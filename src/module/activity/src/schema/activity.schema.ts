import { z } from "zod";

import {
  activityFilter as baseActivityFilter,
  recordParams,
} from "@timestate/feature-audit/read-schema";
import { rpcProcedureInput } from "@timestate/packages-errors";

export {
  activityListData,
  activityRecord,
  recordParams,
} from "@timestate/feature-audit/read-schema";

import { activityGroup } from "./activity.groups.js";

export const activityFilter = baseActivityFilter.safeExtend({ group: activityGroup.optional() });
export type ActivityFilter = z.infer<typeof activityFilter>;

export const preferenceChangeCategory = z.enum([
  "theme",
  "density",
  "sidebar",
  "zoom",
  "language",
  "region",
  "currency",
  "datetime",
  "number-format",
]);
export type PreferenceChangeCategory = z.infer<typeof preferenceChangeCategory>;

const empty = z.strictObject({});
export const activityInputs = {
  activityList: rpcProcedureInput({ body: empty, query: activityFilter }),
  reportPreferenceChange: rpcProcedureInput({
    body: z.strictObject({ category: preferenceChangeCategory }),
  }),
  activityGet: rpcProcedureInput({ body: empty, params: recordParams }),
};
