import { z } from "zod";

import { activityFilter, recordParams } from "@timestate/feature-audit/read-schema";
import { rpcProcedureInput } from "@timestate/packages-errors";

export {
  type ActivityFilter,
  activityFilter,
  activityListData,
  activityRecord,
  recordParams,
} from "@timestate/feature-audit/read-schema";

const empty = z.strictObject({});
export const activityInputs = {
  activityList: rpcProcedureInput({ body: empty, query: activityFilter }),
  activityGet: rpcProcedureInput({ body: empty, params: recordParams }),
};
