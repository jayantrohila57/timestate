import type { FileRow, PrivateFilesExecutor } from "@timestate/module-private-files";

import { and, count, eq, sql } from "drizzle-orm";

import { defaultAiProvider, resolveAiModels } from "@timestate/packages-ai-provider";
import { getUserAiPreference, ragChunk, ragDocument } from "@timestate/packages-db";

import { ragVersion } from "./rag.repository.js";

/** Confirm all actual chunks belong to the current content hash and embedding model. */
export async function reusableImportIndex(
  db: PrivateFilesExecutor,
  row: FileRow,
  env: unknown,
): Promise<number | undefined> {
  const preference = await getUserAiPreference(db, row.ownerId, defaultAiProvider(env));
  const model = resolveAiModels(preference.provider, preference.modelSelections).modelKey;
  const [document] = await db
    .select({ chunkCount: ragDocument.chunkCount })
    .from(ragDocument)
    .where(
      and(
        eq(ragDocument.ownerId, row.ownerId),
        eq(ragDocument.fileId, row.id),
        eq(ragDocument.sourceHash, row.sha256Hex),
        eq(ragDocument.version, ragVersion),
        eq(ragDocument.model, model),
      ),
    );
  if (!document?.chunkCount) return undefined;
  const [chunks] = await db
    .select({
      count: count(),
      valid:
        sql<number>`count(*) filter (where vector_dims(${ragChunk.embedding}) = 768 and length(trim(${ragChunk.content})) > 0)`.mapWith(
          Number,
        ),
    })
    .from(ragChunk)
    .where(eq(ragChunk.fileId, row.id));
  return chunks?.count === document.chunkCount && chunks.valid === chunks.count
    ? chunks.count
    : undefined;
}
