import type { ClassificationDecision } from "@timestate/module-metadata";
import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { WorkflowItemRow } from "./import-workflow.repository.js";
import type { WorkflowItemStatus } from "./import-workflow.schema.js";

import { and, eq, gt, gte, isNotNull, or, sql } from "drizzle-orm";

import { aiUsageEvent, importWorkflowJournal } from "@timestate/packages-db";
import { customMetricsEnabled, emitCommittedMetric } from "@timestate/packages-logger/metrics";

import { importGeneration } from "./import-workflow.dispatcher.js";

type WorkflowWorkerContext = Pick<TimestateRpcContext, "database" | "logger">;
/** Optional aggregate metrics are emitted only after the authoritative terminal transition commits. */
export async function terminalWorkflowMetrics(
  ctx: WorkflowWorkerContext,
  item: WorkflowItemRow,
  status: WorkflowItemStatus,
  classification?: ClassificationDecision,
) {
  if (!(customMetricsEnabled() && ["completed", "failed", "blocked", "canceled"].includes(status)))
    return;
  const classificationOutcome = classification
    ? classification.route
      ? "classified"
      : "review"
    : "not_attempted";
  const tags = { outcome: status, classification: classificationOutcome };
  emitCommittedMetric(true, "timestate.import.terminal", 1, tags);
  emitCommittedMetric(
    true,
    "timestate.import.elapsed_ms",
    Math.max(0, Date.now() - item.createdAt.getTime()),
    tags,
  );
  if (status === "canceled") return; // Running-provider usage may settle after cancellation; ledger remains authoritative.
  try {
    // All actual recorded token usage in this manual generation, excluding earlier separately settled generations.
    const [first] = await ctx.database.db
      .select({ timestamp: sql<Date | null>`min(${importWorkflowJournal.timestamp})` })
      .from(importWorkflowJournal)
      .where(
        and(
          eq(importWorkflowJournal.ownerId, item.ownerId),
          eq(importWorkflowJournal.itemId, item.id),
          gt(importWorkflowJournal.attempt, importGeneration(item)),
        ),
      );
    const boundary =
      first?.timestamp instanceof Date
        ? first.timestamp
        : first?.timestamp
          ? new Date(first.timestamp)
          : item.updatedAt;
    const rows = await ctx.database.db
      .select({
        provider: aiUsageEvent.provider,
        operation: aiUsageEvent.operation,
        tokens: sql<string>`sum(coalesce(${aiUsageEvent.inputTokens}, 0) + coalesce(${aiUsageEvent.outputTokens}, 0))`,
      })
      .from(aiUsageEvent)
      .where(
        and(
          eq(aiUsageEvent.ownerId, item.ownerId),
          eq(aiUsageEvent.itemId, item.id),
          eq(aiUsageEvent.event, "finished"),
          gte(aiUsageEvent.createdAt, boundary),
          or(isNotNull(aiUsageEvent.inputTokens), isNotNull(aiUsageEvent.outputTokens)),
        ),
      )
      .groupBy(aiUsageEvent.provider, aiUsageEvent.operation);
    for (const row of rows)
      emitCommittedMetric(true, "timestate.import.ai_tokens", Number(row.tokens), {
        provider: row.provider,
        purpose: row.operation,
      });
  } catch {
    ctx.logger.warn(
      { module: "upload", errorCode: "METRIC_AGGREGATE_UNAVAILABLE" },
      "import.metric_unavailable",
    );
  }
}
