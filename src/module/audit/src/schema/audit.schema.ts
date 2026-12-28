import { z } from "zod";

import { auditFilter, recordParams } from "@timestate/feature-audit/read-schema";
import { rpcProcedureInput } from "@timestate/packages-errors";

export {
  type ActivityFilter,
  activityListData,
  activityRecord,
  auditFilter,
  recordParams,
} from "@timestate/feature-audit/read-schema";

const empty = z.strictObject({});
export const activityInputs = {
  auditList: rpcProcedureInput({ body: empty, query: auditFilter }),
  auditGet: rpcProcedureInput({ body: empty, params: recordParams }),
};
