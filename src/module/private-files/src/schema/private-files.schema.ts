import { z } from "zod";

export const maxInlineBytes = 10 * 1024 * 1024;
export const id = z.uuid();
export const name = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine(
    (value) =>
      !/[\\/]/u.test(value) &&
      [...value].every((char) => char.charCodeAt(0) >= 32) &&
      value !== "." &&
      value !== "..",
    "Invalid name",
  );
const paging = {
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
};
export const empty = z.strictObject({});
export const params = z.strictObject({ id });
export const filter = z.strictObject({
  ...paging,
  folderId: id.optional(),
  root: z.enum(["true", "false"]).optional(),
  name: z.string().max(200).optional(),
});
export const knownCategories = [
  "bank_statement",
  "credit_card_statement",
  "loan",
  "fixed_deposit",
  "savings",
  "investment",
  "retirement",
  "insurance",
  "payment",
  "tax",
  "receipt",
  "other",
] as const;
export const knownKinds = [
  "pdf",
  "xls",
  "xlsx",
  "csv",
  "txt",
  "jpeg",
  "png",
  "webp",
  "tiff",
  "bmp",
  "gif",
] as const;
export const storageQuotaSegmentId = z.enum([
  ...knownCategories,
  "uncategorized",
  "trash",
  "staging",
  "reserved",
]);
export const storageQuotaSegmentSchema = z.object({
  id: storageQuotaSegmentId,
  bytes: z.number().int().nonnegative(),
  count: z.number().int().nonnegative(),
});
export const storageQuotaTypeSegmentId = z.enum([
  ...knownKinds,
  "unknown",
  "trash",
  "staging",
  "reserved",
]);
export const storageQuotaTypeSegmentSchema = storageQuotaSegmentSchema.extend({
  id: storageQuotaTypeSegmentId,
});
export type StorageQuotaTypeSegment = z.infer<typeof storageQuotaTypeSegmentSchema>;
export const storageQuotaSchema = z.object({
  limitBytes: z.number().int().nonnegative(),
  usedBytes: z.number().int().nonnegative(),
  reservedBytes: z.number().int().nonnegative(),
  remainingBytes: z.number().int().nonnegative(),
  segments: z.array(storageQuotaSegmentSchema).max(storageQuotaSegmentId.options.length),
  typeSegments: z
    .array(storageQuotaTypeSegmentSchema)
    .max(storageQuotaTypeSegmentId.options.length),
});
export type StorageQuota = z.infer<typeof storageQuotaSchema>;
export type StorageQuotaSegment = z.infer<typeof storageQuotaSegmentSchema>;
export const knownInspectionStatuses = [
  "not_inspected",
  "inspecting",
  "ready",
  "partial",
  "password_required",
  "failed",
  "unsupported",
] as const;
export const fileFilter = filter
  .extend({
    category: z.enum([...knownCategories, "uncategorized"]).optional(),
    tagIds: z
      .union([id, z.array(id).max(50)])
      .transform((value) => [...new Set(typeof value === "string" ? [value] : value)])
      .optional(),
    tagMode: z.enum(["all", "any"]).default("all"),
    kind: z.enum(knownKinds).optional(),
    sortBy: z.enum(["type", "size", "uploaded"]).optional(),
    inspectionStatus: z.enum(knownInspectionStatuses).optional(),
    createdFrom: z.iso.datetime().optional(),
    createdTo: z.iso.datetime().optional(),
  })
  .refine(
    (value) => !(value.createdFrom && value.createdTo) || value.createdFrom <= value.createdTo,
    "Invalid date range",
  );
export const folderBody = z.strictObject({ name, parentId: id.nullable().optional() });
export const updateFolder = z
  .strictObject({ name: name.optional(), parentId: id.nullable().optional() })
  .refine((value) => value.name !== undefined || value.parentId !== undefined, "Provide a change");
export const updateFile = z
  .strictObject({
    fileName: name.optional(),
    folderId: id.nullable().optional(),
    restoreOriginalName: z.literal(true).optional(),
  })
  .refine(
    (value) =>
      (value.fileName !== undefined ||
        value.folderId !== undefined ||
        value.restoreOriginalName === true) &&
      !(value.restoreOriginalName && value.fileName !== undefined),
    "Provide a change",
  );

export const uploadBody = z.strictObject({
  fileName: name,
  mimeType: z.string().trim().min(1).max(200),
  folderId: id.nullable().optional(),
  contentBase64: z
    .string()
    .min(4)
    .max(Math.ceil(maxInlineBytes / 3) * 4)
    .refine(
      (value) => /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(value),
      "Invalid base64",
    ),
});
export const fileRecordSchema = z.object({
  id,
  ownerId: z.string(),
  folderId: id.nullable(),
  fileName: z.string(),
  originalFileName: z.string().optional(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  sha256Hex: z.string().regex(/^[0-9a-f]{64}$/u),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const systemFolderKeys = [
  "banking",
  "credit_borrowing",
  "retirement",
  "investments",
  "insurance",
  "payments",
  "uncategorized",
] as const;
export const folderRecordSchema = z.object({
  id,
  ownerId: z.string(),
  parentId: id.nullable(),
  name: z.string(),
  systemKey: z.enum(systemFolderKeys).nullable(),
  childItemCount: z.number().int().nonnegative().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
function listData<T extends z.ZodType>(schema: T) {
  return z.object({
    items: z.array(schema),
    total: z.number().int().nonnegative(),
    limit: z.number().int(),
    offset: z.number().int(),
  });
}
export const fileListSchema = listData(
  fileRecordSchema.extend({
    kind: z.enum(knownKinds).nullable(),
    category: z.enum(knownCategories).nullable(),
    tags: z.array(z.object({ id, name: z.string() })),
    inspectionStatus: z.enum(knownInspectionStatuses),
  }),
);
export const folderListSchema = listData(
  folderRecordSchema.extend({ childItemCount: z.number().int().nonnegative() }),
);
export const downloadSchema = z.object({ file: fileRecordSchema, contentBase64: z.string() });
export const deletedSchema = z.object({ id, deleted: z.literal(true) });
export type FolderRecord = z.infer<typeof folderRecordSchema>;
export type FileRecord = z.infer<typeof fileRecordSchema>;
export type ListFilter = z.infer<typeof filter>;
export type FileListFilter = z.infer<typeof fileFilter>;
export type FolderBody = z.infer<typeof folderBody>;
export type UpdateFolder = z.infer<typeof updateFolder>;
export type UpdateFile = z.infer<typeof updateFile>;
export type UploadBody = z.infer<typeof uploadBody>;
