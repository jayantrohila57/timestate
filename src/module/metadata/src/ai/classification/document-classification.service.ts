import type { PrivateFilesExecutor } from "@timestate/module-private-files";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { DocumentRouteKey } from "./document-classification.catalog.js";

import { randomUUID } from "node:crypto";

import { and, asc, eq, isNull, sql } from "drizzle-orm";

import { privateFilesRepository } from "@timestate/module-private-files";
import { AiPolicyError, type AiProvider } from "@timestate/packages-ai-provider";
import { fileCategory, privateFile, privateFolder, schema } from "@timestate/packages-db";
import { setSafeSpanFields, withSafeSpan } from "@timestate/packages-logger";

import {
  documentClassificationCandidates,
  documentRoutes,
} from "./document-classification.catalog.js";
import { documentDisplayName, explicitDocumentDate } from "./document-display-name.js";

const { ragDocument, ragChunk } = schema;
export type ClassificationDecision =
  | { route: DocumentRouteKey; reasonCode: "CLASSIFIED"; documentDate?: string }
  | {
      route: null;
      reasonCode:
        | "CLASSIFICATION_REVIEW"
        | "CLASSIFICATION_UNAVAILABLE"
        | "AI_DISABLED"
        | "AI_QUOTA_EXCEEDED"
        | "AI_PROVIDER_CHANGED"
        | "AI_PROVIDER_UNAVAILABLE"
        | "AI_RATE_LIMITED";
      retryAfterSeconds?: number;
    };
type Context = Pick<TimestateRpcContext, "database" | "ollama">;

/** Use only the current hash's indexed source text; neither filename nor model output is a folder path. */
type ClassificationOptions = {
  ctx: Context;
  provider: AiProvider;
  ownerId: string;
  fileId: string;
  workflowId: string;
  itemId: string;
  signal: AbortSignal;
};
export async function classifyIndexedDocument(
  options: ClassificationOptions,
): Promise<ClassificationDecision> {
  return withSafeSpan(
    "document.classify",
    { module: "metadata", provider: options.provider.id },
    async (span) => {
      const result = await classifyIndexedDocumentBody(options);
      setSafeSpanFields(span, {
        outcome: result.route ? "classified" : "review",
        errorCode: result.reasonCode,
      });
      return result;
    },
  );
}
async function classifyIndexedDocumentBody(
  options: ClassificationOptions,
): Promise<ClassificationDecision> {
  const { ctx, provider, ownerId, fileId, workflowId, itemId, signal } = options;
  try {
    signal.throwIfAborted();
    const chunks = await ctx.database.db
      .select({ content: sql<string>`substring(${ragChunk.content} from 1 for 3000)` })
      .from(ragChunk)
      .innerJoin(ragDocument, eq(ragDocument.fileId, ragChunk.fileId))
      .innerJoin(
        privateFile,
        and(
          eq(privateFile.id, ragDocument.fileId),
          eq(privateFile.ownerId, ragDocument.ownerId),
          eq(privateFile.sha256Hex, ragDocument.sourceHash),
          isNull(privateFile.deletedAt),
        ),
      )
      .where(and(eq(ragDocument.ownerId, ownerId), eq(ragDocument.fileId, fileId)))
      .orderBy(asc(ragChunk.ordinal))
      .limit(3);
    const text = chunks
      .map((row) => row.content)
      .join("\n")
      .slice(0, 3000);
    const candidates = documentClassificationCandidates(text);
    // Never guess when evidence is absent or conflicting. No unnecessary model call in that case.
    const candidate = candidates.length === 1 ? candidates[0] : undefined;
    if (!candidate) return { route: null, reasonCode: "CLASSIFICATION_REVIEW" };
    const entry = documentRoutes[candidate];
    const confirmed = await provider.confirmClassification({
      candidate,
      description: `${entry.rootName} / ${entry.folder}`,
      text,
      workflowId,
      itemId,
      signal,
    });
    const documentDate = explicitDocumentDate(text);
    return confirmed
      ? { route: candidate, reasonCode: "CLASSIFIED", ...(documentDate ? { documentDate } : {}) }
      : { route: null, reasonCode: "CLASSIFICATION_REVIEW" };
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof AiPolicyError && error.code === "AI_RATE_LIMITED")
      return {
        route: null,
        reasonCode: error.code,
        retryAfterSeconds: error.retryAfterSeconds ?? 8,
      };
    return {
      route: null,
      reasonCode: error instanceof AiPolicyError ? error.code : "CLASSIFICATION_UNAVAILABLE",
    };
  }
}

type Assignment = "FOLDER_ASSIGNED" | "FOLDER_PRESERVED" | "FOLDER_REVIEW";
const active = (ownerId: string) =>
  and(eq(privateFolder.ownerId, ownerId), isNull(privateFolder.deletedAt));

async function destination(tx: PrivateFilesExecutor, ownerId: string, routeKey: DocumentRouteKey) {
  const route = documentRoutes[routeKey];
  let [root] = await tx
    .select()
    .from(privateFolder)
    .where(
      and(active(ownerId), eq(privateFolder.systemKey, route.root), isNull(privateFolder.parentId)),
    )
    .limit(1);
  if (!root) {
    const matching = await tx
      .select()
      .from(privateFolder)
      .where(
        and(
          active(ownerId),
          isNull(privateFolder.parentId),
          eq(privateFolder.name, route.rootName),
        ),
      )
      .limit(2);
    if (matching.length) return null; // Never adopt or duplicate an ambiguous manual root.
    root = await privateFilesRepository.insertFolder(tx, {
      id: randomUUID(),
      ownerId,
      name: route.rootName,
      systemKey: route.root,
      parentId: null,
    });
  }
  const children = await tx
    .select()
    .from(privateFolder)
    .where(
      and(
        active(ownerId),
        eq(privateFolder.parentId, root.id),
        eq(privateFolder.name, route.folder),
      ),
    )
    .limit(2);
  if (children.length > 1) return null;
  if (children[0]) return children[0].id;
  return (
    await privateFilesRepository.insertFolder(tx, {
      id: randomUUID(),
      ownerId,
      name: route.folder,
      parentId: root.id,
    })
  ).id;
}

/** Called inside the upload worker's owner-scoped transaction after verifying its current lease. */
export async function applyDocumentClassification(
  tx: PrivateFilesExecutor,
  ownerId: string,
  fileId: string,
  explicitFolderId: string | null,
  decision: ClassificationDecision,
): Promise<Assignment> {
  if (!decision.route) return "FOLDER_REVIEW";
  const file = await privateFilesRepository.findFile(tx, ownerId, fileId);
  if (!file) return "FOLDER_REVIEW";
  const route = documentRoutes[decision.route];
  const [category] = await tx
    .select()
    .from(fileCategory)
    .where(and(eq(fileCategory.ownerId, ownerId), eq(fileCategory.fileId, fileId)))
    .limit(1);
  // A conflicting manual category is authoritative; do not route against it.
  if (category && category.category !== route.category) return "FOLDER_PRESERVED";
  if (!category)
    await tx
      .insert(fileCategory)
      .values({ ownerId, fileId, category: route.category })
      .onConflictDoNothing();
  if (explicitFolderId) return "FOLDER_PRESERVED";
  const current = file.folderId
    ? await privateFilesRepository.findFolder(tx, ownerId, file.folderId)
    : undefined;
  if (file.folderId && current?.systemKey !== "uncategorized") return "FOLDER_PRESERVED";
  const folderId = await destination(tx, ownerId, decision.route);
  if (!folderId) return "FOLDER_REVIEW";
  await tx
    .update(privateFile)
    .set({ folderId, updatedAt: new Date() })
    .where(
      and(
        eq(privateFile.id, fileId),
        eq(privateFile.ownerId, ownerId),
        isNull(privateFile.deletedAt),
      ),
    );
  return "FOLDER_ASSIGNED";
}

/** Owner-locked finalization. Filename is metadata only; bytes, hash and object key are untouched. */
export async function applyAutomaticDocumentName(
  tx: PrivateFilesExecutor,
  ownerId: string,
  fileId: string,
  decision: ClassificationDecision,
) {
  const file = await privateFilesRepository.findFile(tx, ownerId, fileId);
  if (!file?.originalFileName || file.renameState !== "pending") return;
  const condition = and(
    eq(privateFile.id, fileId),
    eq(privateFile.ownerId, ownerId),
    isNull(privateFile.deletedAt),
    eq(privateFile.renameState, "pending"),
  );
  if (!decision.route) {
    await tx.update(privateFile).set({ renameState: "skipped" }).where(condition);
    return;
  }
  for (let suffix = 1; suffix <= 100; suffix++) {
    const candidate = documentDisplayName(
      decision.route,
      file.originalFileName,
      decision.documentDate,
      suffix,
    );
    if (!candidate) break;
    if (candidate === file.fileName) break;
    const [collision] = await tx
      .select({ id: privateFile.id })
      .from(privateFile)
      .where(
        and(
          eq(privateFile.ownerId, ownerId),
          isNull(privateFile.deletedAt),
          sql`lower(${privateFile.fileName}) = lower(${candidate})`,
        ),
      )
      .limit(1);
    if (collision) continue;
    await tx
      .update(privateFile)
      .set({ fileName: candidate, renameState: "auto", updatedAt: new Date() })
      .where(condition);
    return;
  }
  await tx.update(privateFile).set({ renameState: "skipped" }).where(condition);
}
