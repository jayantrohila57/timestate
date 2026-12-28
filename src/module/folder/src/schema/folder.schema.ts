import {
  deletedSchema,
  empty,
  filter,
  folderBody,
  folderListSchema,
  folderRecordSchema,
  params,
  updateFolder,
} from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export { deletedSchema, filter, folderListSchema, folderRecordSchema, params };
export const inputs = {
  folderCreate: rpcProcedureInput({ body: folderBody }),
  folderList: rpcProcedureInput({ body: empty, query: filter }),
  folderGet: rpcProcedureInput({ body: empty, params }),
  folderUpdate: rpcProcedureInput({ body: updateFolder, params }),
  folderDelete: rpcProcedureInput({ body: empty, params }),
};
