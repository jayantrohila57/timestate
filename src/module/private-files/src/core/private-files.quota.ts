import type { PrivateFilesExecutor } from "../repositories/private-files.repository.js";
import type {
  StorageQuota,
  StorageQuotaSegment,
  StorageQuotaTypeSegment,
} from "../schema/private-files.schema.js";

import { and, count, eq, inArray, notInArray, sql } from "drizzle-orm";

import {
  fileCategory,
  fileUpload,
  fileUploadChunk,
  privateFile,
  resolveUserEntitlements,
} from "@timestate/packages-db";
import { failed } from "@timestate/packages-errors";

import {
  knownCategories,
  knownKinds,
  storageQuotaSegmentId,
  storageQuotaTypeSegmentId,
} from "../schema/private-files.schema.js";

export type StorageEntitlementPolicy = {
  limitBytes(ownerId: string): number | Promise<number>;
};
export const storageEntitlementPolicy: StorageEntitlementPolicy = {
  limitBytes: (ownerId) => resolveUserEntitlements(ownerId).storageBytes,
};
type StorageProbe = { objectExists(key: string): Promise<boolean> };
const activeStatuses = ["initiated", "uploading"];

export function calculateStorageQuota(
  limitBytes: number,
  segments: StorageQuotaSegment[],
  typeSegments: StorageQuotaTypeSegment[],
): StorageQuota {
  const usedBytes = segments.reduce(
    (total, segment) => total + (segment.id === "reserved" ? 0 : segment.bytes),
    0,
  );
  const reservedBytes = segments.find((segment) => segment.id === "reserved")?.bytes ?? 0;
  return {
    limitBytes,
    usedBytes,
    reservedBytes,
    remainingBytes: Math.max(0, limitBytes - usedBytes - reservedBytes),
    segments,
    typeSegments,
  };
}

export async function readStorageQuota(
  db: PrivateFilesExecutor,
  ownerId: string,
  storage: StorageProbe,
  policy = storageEntitlementPolicy,
): Promise<StorageQuota> {
  const category = sql<string>`case
    when ${privateFile.deletedAt} is not null then 'trash'
    when ${inArray(fileCategory.category, [...knownCategories])} then ${fileCategory.category}
    else 'uncategorized' end`;
  // Match the normalized file list kind; upload validation binds the extension to the actual file format.
  const kind = sql<string>`case lower(split_part(${privateFile.fileName}, '.', -1)) when 'jpg' then 'jpeg' when 'tif' then 'tiff' else lower(split_part(${privateFile.fileName}, '.', -1)) end`;
  const type = sql<string>`case
    when ${privateFile.deletedAt} is not null then 'trash'
    when ${kind} in (${sql.join(
      knownKinds.map((value) => sql`${value}`),
      sql`, `,
    )}) then ${kind}
    else 'unknown' end`;
  const fileSegments = await db
    .select({
      id: category,
      type,
      bytes: sql<number>`coalesce(sum(${privateFile.sizeBytes}), 0)`.mapWith(Number),
      count: count(),
    })
    .from(privateFile)
    .leftJoin(
      fileCategory,
      and(eq(fileCategory.fileId, privateFile.id), eq(fileCategory.ownerId, privateFile.ownerId)),
    )
    .where(eq(privateFile.ownerId, ownerId))
    .groupBy(sql.raw("1"), sql.raw("2"));
  const categoryMap = new Map<StorageQuotaSegment["id"], StorageQuotaSegment>();
  const typeMap = new Map<StorageQuotaTypeSegment["id"], StorageQuotaTypeSegment>();
  for (const segment of fileSegments) {
    const id = storageQuotaSegmentId.parse(segment.id);
    const typeId = storageQuotaTypeSegmentId.parse(segment.type);
    const categoryExisting = categoryMap.get(id);
    const typeExisting = typeMap.get(typeId);
    categoryMap.set(id, {
      id,
      bytes: segment.bytes + (categoryExisting?.bytes ?? 0),
      count: segment.count + (categoryExisting?.count ?? 0),
    });
    typeMap.set(typeId, {
      id: typeId,
      bytes: segment.bytes + (typeExisting?.bytes ?? 0),
      count: segment.count + (typeExisting?.count ?? 0),
    });
  }
  const segments = [...categoryMap.values()];
  const typeSegments = [...typeMap.values()];
  const [reserved] = await db
    .select({
      bytes: sql<number>`coalesce(sum(${fileUpload.totalBytes}), 0)`.mapWith(Number),
      count: count(),
    })
    .from(fileUpload)
    .where(and(eq(fileUpload.ownerId, ownerId), inArray(fileUpload.status, activeStatuses)));
  const terminal = await db
    .select({
      key: fileUploadChunk.objectKey,
      bytes: fileUploadChunk.sizeBytes,
      uploadId: fileUploadChunk.uploadId,
    })
    .from(fileUploadChunk)
    .innerJoin(fileUpload, eq(fileUploadChunk.uploadId, fileUpload.id))
    .where(and(eq(fileUpload.ownerId, ownerId), notInArray(fileUpload.status, activeStatuses)));
  let retained = 0;
  const retainedUploads = new Set<string>();
  // Old successful staging records remain in DB; do bounded concurrent HEADs on only tracked terminal keys.
  // An unavailable storage backend must fail closed rather than underestimate retained bytes.
  for (let i = 0; i < terminal.length; i += 16) {
    const sizes = await Promise.all(
      terminal.slice(i, i + 16).map(async (chunk) => {
        if (!(await storage.objectExists(chunk.key))) return 0;
        retainedUploads.add(chunk.uploadId);
        return chunk.bytes;
      }),
    );
    retained += sizes.reduce((total, size) => total + size, 0);
  }
  if (retainedUploads.size) {
    const staging = { id: "staging", bytes: retained, count: retainedUploads.size } as const;
    segments.push(staging);
    typeSegments.push(staging);
  }
  if (reserved?.count) {
    const reservation = { id: "reserved", bytes: reserved.bytes, count: reserved.count } as const;
    segments.push(reservation);
    typeSegments.push(reservation);
  }
  segments.sort(
    (a, b) =>
      storageQuotaSegmentId.options.indexOf(a.id) - storageQuotaSegmentId.options.indexOf(b.id),
  );
  typeSegments.sort(
    (a, b) =>
      storageQuotaTypeSegmentId.options.indexOf(a.id) -
      storageQuotaTypeSegmentId.options.indexOf(b.id),
  );
  return calculateStorageQuota(await policy.limitBytes(ownerId), segments, typeSegments);
}

export async function checkStorageQuota(
  db: PrivateFilesExecutor,
  ownerId: string,
  storage: StorageProbe,
  requestedBytes: number,
) {
  try {
    const quota = await readStorageQuota(db, ownerId, storage);
    return requestedBytes <= quota.remainingBytes
      ? null
      : failed("Storage quota exceeded", {
          code: "STORAGE_QUOTA_EXCEEDED",
          details: { ...quota, requestedBytes },
        });
  } catch {
    return failed("Storage quota is unavailable; retry later", { code: "STORAGE_PING_FAILED" });
  }
}
