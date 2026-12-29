export type {
  CreateObjectStorageServiceOptions,
  CreateVercelBlobObjectStorageServiceOptions,
  ObjectStorageService,
  PutObjectParams,
} from "./types/object-storage.types.js";

export { createVercelBlobObjectStorageService } from "./core/object-storage.blob.js";
export { maxObjectBodyBytes, ObjectStorageError } from "./core/object-storage.body.js";
export { createObjectStorageService } from "./core/object-storage.client.js";
