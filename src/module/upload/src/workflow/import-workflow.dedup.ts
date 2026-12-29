import type { PrivateFilesExecutor } from "@timestate/module-private-files";
import type { WorkflowItemRow } from "./import-workflow.repository.js";

import { randomUUID } from "node:crypto";

import { and, desc, eq, gt, ne } from "drizzle-orm";

import { reusableImportIndex } from "@timestate/module-metadata";
import { privateFilesRepository } from "@timestate/module-private-files";
import { fileCategory, importWorkflowItem, importWorkflowJournal } from "@timestate/packages-db";

type ClaimResolution =
  | { kind: "reuse"; row: WorkflowItemRow }
  | { kind: "defer" }
  | { kind: "process" };

/**
 * Caller holds the owner advisory transaction lock. Check all same-file claims before
 * claiming a lease, then complete deduplicated items only from a valid organized index.
 */
export async function resolveDuplicateWorkflowClaim(
  tx: PrivateFilesExecutor,
  item: WorkflowItemRow,
  env: unknown,
): Promise<ClaimResolution> {
  if (!item.fileId) return { kind: "process" };
  const sameFile = and(
    eq(importWorkflowItem.ownerId, item.ownerId),
    eq(importWorkflowItem.fileId, item.fileId),
    ne(importWorkflowItem.id, item.id),
  );
  const [running] = await tx
    .select({ id: importWorkflowItem.id })
    .from(importWorkflowItem)
    .where(
      and(
        sameFile,
        eq(importWorkflowItem.status, "running"),
        gt(importWorkflowItem.leaseUntil, new Date()),
      ),
    )
    .limit(1);
  if (running) return { kind: "defer" };
  const file = await privateFilesRepository.findFile(tx, item.ownerId, item.fileId);
  if (!file?.folderId) return { kind: "process" };
  const folder = await privateFilesRepository.findFolder(tx, item.ownerId, file.folderId);
  if (!folder || folder.systemKey === "uncategorized") return { kind: "process" };
  const [category] = await tx
    .select({ value: fileCategory.category })
    .from(fileCategory)
    .where(and(eq(fileCategory.ownerId, item.ownerId), eq(fileCategory.fileId, item.fileId)));
  if (!category?.value) return { kind: "process" };
  const [previous] = await tx
    .select()
    .from(importWorkflowItem)
    .where(and(sameFile, eq(importWorkflowItem.status, "completed")))
    .orderBy(desc(importWorkflowItem.updatedAt))
    .limit(1);
  if (!previous) return { kind: "process" };
  const history = await tx
    .select()
    .from(importWorkflowJournal)
    .where(
      and(
        eq(importWorkflowJournal.ownerId, item.ownerId),
        eq(importWorkflowJournal.itemId, previous.id),
      ),
    )
    .orderBy(desc(importWorkflowJournal.timestamp));
  const classified = history.find(
    (event) => event.substep === "classify_document" && event.status !== "running",
  );
  const organized = history.find(
    (event) => event.substep === "organize_file" && event.status !== "running",
  );
  if (
    classified?.reasonCode !== "CLASSIFIED" ||
    !["FOLDER_ASSIGNED", "FOLDER_PRESERVED"].includes(organized?.reasonCode ?? "")
  )
    return { kind: "process" };
  const chunks = await reusableImportIndex(tx, file, env);
  if (!chunks || previous.chunkCount !== chunks) return { kind: "process" };
  const now = new Date();
  const [row] = await tx
    .update(importWorkflowItem)
    .set({
      status: "completed",
      stage: "indexing",
      reasonCode: "DUPLICATE_REUSED",
      chunkCount: chunks,
      runToken: null,
      leaseUntil: null,
      updatedAt: now,
    })
    .where(and(eq(importWorkflowItem.id, item.id), eq(importWorkflowItem.ownerId, item.ownerId)))
    .returning();
  if (!row) throw new Error("Duplicate reuse update lost");
  await tx.insert(importWorkflowJournal).values(
    [
      { substep: "classify_document", reasonCode: classified.reasonCode },
      { substep: "organize_file", reasonCode: organized?.reasonCode ?? "FOLDER_PRESERVED" },
      { substep: "save_index", reasonCode: "DUPLICATE_REUSED" },
    ].map((event) => ({
      ...event,
      id: randomUUID(),
      ownerId: item.ownerId,
      batchId: item.batchId,
      itemId: item.id,
      attempt: item.attempts,
      stage: "indexing",
      status: "skipped",
      endedAt: now,
      timestamp: now,
    })),
  );
  return { kind: "reuse", row };
}
