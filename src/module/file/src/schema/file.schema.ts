import {
  deletedSchema,
  downloadSchema,
  empty,
  fileFilter,
  fileListSchema,
  fileRecordSchema,
  knownKinds,
  maxInlineBytes,
  params,
  storageQuotaSchema,
  updateFile,
  uploadBody,
} from "@timestate/module-private-files/schemas";
import { rpcProcedureInput } from "@timestate/packages-errors";

export type {
  StorageQuota,
  StorageQuotaSegment,
  StorageQuotaTypeSegment,
} from "@timestate/module-private-files/schemas";

export {
  deletedSchema,
  downloadSchema,
  fileFilter,
  fileListSchema,
  fileRecordSchema,
  knownKinds,
  maxInlineBytes,
  params,
  storageQuotaSchema,
};
export const inputs = {
  fileStorageQuota: rpcProcedureInput({ body: empty }),
  fileUpload: rpcProcedureInput({ body: uploadBody }),
  fileList: rpcProcedureInput({ body: empty, query: fileFilter }),
  fileGet: rpcProcedureInput({ body: empty, params }),
  fileUpdate: rpcProcedureInput({ body: updateFile, params }),
  fileDelete: rpcProcedureInput({ body: empty, params }),
  fileDownload: rpcProcedureInput({ body: empty, params }),
};
