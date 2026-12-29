import type { FileRow } from "@timestate/module-private-files";
import type { Db } from "@timestate/packages-db";
import type { RagChunk, RagSearchResult } from "./rag.contracts.js";

import { and, cosineDistance, eq, exists, isNull, or, sql } from "drizzle-orm";

import { privateFilesRepository } from "@timestate/module-private-files";
import { privateFile, schema } from "@timestate/packages-db";

const { ragDocument, ragChunk, importWorkflowItem } = schema;

export const ragVersion = "positioned-rows-v1";
export const ragModel = "embeddinggemma:300m-qat-q8_0";

export async function indexedCount(db: Db, row: FileRow, modelKey = ragModel) {
  const [indexed] = await db
    .select({ count: ragDocument.chunkCount })
    .from(ragDocument)
    .where(
      and(
        eq(ragDocument.fileId, row.id),
        eq(ragDocument.ownerId, row.ownerId),
        eq(ragDocument.sourceHash, row.sha256Hex),
        eq(ragDocument.version, ragVersion),
        eq(ragDocument.model, modelKey),
      ),
    );
  return indexed?.count;
}

export function replaceRagIndex(
  db: Db,
  row: FileRow,
  chunks: (RagChunk & { embedding: number[] })[],
  assertCurrent: () => Promise<boolean>,
  modelKey = ragModel,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${row.ownerId}))`);
    const active = await privateFilesRepository.findFile(tx, row.ownerId, row.id);
    if (
      !active ||
      active.sha256Hex !== row.sha256Hex ||
      active.objectKey !== row.objectKey ||
      !(await assertCurrent())
    )
      return false;
    await tx
      .delete(ragDocument)
      .where(and(eq(ragDocument.fileId, row.id), eq(ragDocument.ownerId, row.ownerId)));
    await tx.insert(ragDocument).values({
      fileId: row.id,
      ownerId: row.ownerId,
      sourceHash: row.sha256Hex,
      version: ragVersion,
      model: modelKey,
      chunkCount: chunks.length,
    });
    for (let i = 0; i < chunks.length; i += 30) {
      await tx.insert(ragChunk).values(
        chunks.slice(i, i + 30).map((chunk, offset) => ({
          fileId: row.id,
          ordinal: i + offset,
          sourcePage: chunk.page,
          rowStart: chunk.rowStart,
          rowEnd: chunk.rowEnd,
          content: chunk.content,
          embedding: chunk.embedding,
        })),
      );
    }
    // If the job was cancelled while writing, roll back instead of publishing partial data.
    if (!(await assertCurrent())) throw new Error("RAG_ATTEMPT_CANCELLED");
    return true;
  });
}

export async function searchRagIndex(
  db: Db,
  ownerId: string,
  query: string,
  embedding: number[],
  limit: number,
  fileId?: string,
  requireCompletedWorkflow = true,
  modelKey = ragModel,
): Promise<RagSearchResult[]> {
  const lexical = sql<number>`ts_rank_cd(to_tsvector('simple', ${ragChunk.content}), plainto_tsquery('simple', ${query}))`;
  const vector = sql<number>`(1 - (${cosineDistance(ragChunk.embedding, embedding)}))`;
  const score =
    sql<number>`case when ${ragDocument.model} = ${modelKey} then (0.65 * ${vector} + 0.35 * (${lexical} / (1 + ${lexical}))) else (0.35 * (${lexical} / (1 + ${lexical}))) end`.mapWith(
      Number,
    );
  return db
    .select({
      fileId: ragChunk.fileId,
      sourceHash: ragDocument.sourceHash,
      ordinal: ragChunk.ordinal,
      page: ragChunk.sourcePage,
      rowStart: ragChunk.rowStart,
      rowEnd: ragChunk.rowEnd,
      content: ragChunk.content,
      score,
    })
    .from(ragChunk)
    .innerJoin(ragDocument, eq(ragChunk.fileId, ragDocument.fileId))
    .innerJoin(
      privateFile,
      and(
        eq(privateFile.id, ragDocument.fileId),
        eq(privateFile.ownerId, ragDocument.ownerId),
        eq(privateFile.sha256Hex, ragDocument.sourceHash),
      ),
    )
    .where(
      and(
        eq(ragDocument.ownerId, ownerId),
        eq(privateFile.ownerId, ownerId),
        isNull(privateFile.deletedAt),
        eq(ragDocument.version, ragVersion),
        or(eq(ragDocument.model, modelKey), sql`${lexical} > 0`),
        fileId ? eq(ragDocument.fileId, fileId) : undefined,
        requireCompletedWorkflow
          ? exists(
              db
                .select({ id: importWorkflowItem.id })
                .from(importWorkflowItem)
                .where(
                  and(
                    eq(importWorkflowItem.fileId, ragDocument.fileId),
                    eq(importWorkflowItem.ownerId, ownerId),
                    eq(importWorkflowItem.status, "completed"),
                  ),
                ),
            )
          : undefined,
      ),
    )
    .orderBy(sql`${score} desc`, ragChunk.fileId, ragChunk.ordinal)
    .limit(limit);
}
