export type { RegisterPrivateFilesWiringHarnessOptions } from "./api/private-files.harness.js";
export type {
  CreatePrivateFileServiceOptions,
  PrivateFileRecord,
  PrivateFileStore,
} from "./types/private-files.types.js";

export { routeDocs } from "./api/private-files.docs.js";
export {
  privateFilesWiringBasePath,
  registerPrivateFilesWiringHarness,
} from "./api/private-files.harness.js";
export { privateFilesAction } from "./controllers/private-files.controller.js";
export { findVerifiedContentMatch } from "./core/private-files.dedup.js";
export {
  fileKind,
  isOle,
  supportedDeclaredFile,
  validateStatementFormat,
  validText,
} from "./core/private-files.formats.js";
export { createMemoryPrivateFileStore } from "./core/private-files.memory.js";
export { defaultPrivateFileUploadPolicy } from "./core/private-files.policy.js";
export {
  calculateStorageQuota,
  checkStorageQuota,
  readStorageQuota,
  storageEntitlementPolicy,
} from "./core/private-files.quota.js";
export { buildPrivateObjectKey, createPrivateFileService } from "./core/private-files.service.js";
export {
  type FileRow,
  type FolderRow,
  type PrivateFilesExecutor,
  privateFilesRepository,
  toFileRecord,
  toFolderRecord,
} from "./repositories/private-files.repository.js";
