import type { AiModelPurpose, AiModelSelections, AiProviderKey } from "./db.ai.schema.js";
import type { Db } from "./db.types.js";

import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { aiUsageEvent, userAiPreference } from "./db.ai.schema.js";
import { defaultCloudRateLimit, rateLimitWaitMs } from "./db.ai-rate-limit.js";
import { resolveUserEntitlements } from "./db.entitlements.js";

const aiOwnerLock = (ownerId: string) =>
  sql`select pg_advisory_xact_lock(hashtext(${"ai:" + ownerId}))`;
export async function getUserAiPreference(
  db: Pick<Db, "select">,
  ownerId: string,
  defaultProvider: AiProviderKey = "ollama",
) {
  const [row] = await db
    .select({
      enabled: userAiPreference.enabled,
      provider: userAiPreference.provider,
      modelSelections: userAiPreference.modelSelections,
    })
    .from(userAiPreference)
    .where(eq(userAiPreference.ownerId, ownerId))
    .limit(1);
  return (
    row ?? { enabled: true, provider: defaultProvider, modelSelections: {} as AiModelSelections }
  );
}
export async function isUserAiEnabled(db: Pick<Db, "select">, ownerId: string) {
  return (await getUserAiPreference(db, ownerId)).enabled;
}
export async function setUserAiPreference(
  db: Db,
  ownerId: string,
  patch: {
    enabled?: boolean | undefined;
    provider?: AiProviderKey | undefined;
    modelSelection?:
      | { provider: AiProviderKey; purpose: AiModelPurpose; modelId: string }
      | undefined;
  },
  defaultProvider: AiProviderKey = "ollama",
) {
  return db.transaction(async (tx) => {
    await tx.execute(aiOwnerLock(ownerId));
    const current = await getUserAiPreference(tx, ownerId, defaultProvider);
    const modelSelections = { ...current.modelSelections };
    if (patch.modelSelection) {
      const { provider, purpose, modelId } = patch.modelSelection;
      modelSelections[provider] = { ...modelSelections[provider], [purpose]: modelId };
    }
    const next = {
      modelSelections,
      enabled: patch.enabled ?? current.enabled,
      provider: patch.provider ?? current.provider,
    };
    await tx
      .insert(userAiPreference)
      .values({ ownerId, ...next })
      .onConflictDoUpdate({
        target: userAiPreference.ownerId,
        set: { ...next, updatedAt: new Date() },
      });
    return next;
  });
}
export async function setUserAiEnabled(db: Db, ownerId: string, enabled: boolean) {
  return setUserAiPreference(db, ownerId, { enabled });
}
const started = alias(aiUsageEvent, "ai_started");
const finished = alias(aiUsageEvent, "ai_finished");
const joinFinished = and(
  eq(started.callId, finished.callId),
  eq(started.ownerId, finished.ownerId),
  eq(finished.event, "finished"),
);
const charge = sql<number>`coalesce(${finished.chargedTokens}, ${started.reservedTokens}, 0)`;
export type AiUsageStart = Pick<
  typeof aiUsageEvent.$inferInsert,
  "callId" | "ownerId" | "provider" | "model" | "operation" | "module" | "workflowId" | "itemId"
> & { reservedTokens: number };
/** Serialize reservations and preference changes per owner, never hold the lock during network inference. */
export async function reserveUserAiCall(
  db: Db,
  event: AiUsageStart,
  defaultProvider: AiProviderKey = "ollama",
): Promise<
  | "reserved"
  | "AI_DISABLED"
  | "AI_QUOTA_EXCEEDED"
  | "AI_PROVIDER_CHANGED"
  | { code: "AI_RATE_LIMITED"; retryAfterSeconds: number }
> {
  if (
    !Number.isSafeInteger(event.reservedTokens) ||
    event.reservedTokens <= 0 ||
    event.reservedTokens > resolveUserEntitlements(event.ownerId).aiTokens
  )
    return "AI_QUOTA_EXCEEDED";
  return db.transaction(async (tx) => {
    await tx.execute(aiOwnerLock(event.ownerId));
    const preference = await getUserAiPreference(tx, event.ownerId, defaultProvider);
    if (!preference.enabled) return "AI_DISABLED";
    if (
      ["ollama", "google", "gateway"].includes(event.provider) &&
      preference.provider !== event.provider
    )
      return "AI_PROVIDER_CHANGED";
    const [spent] = await tx
      .select({ tokens: sql<number>`coalesce(sum(${charge}),0)`.mapWith(Number) })
      .from(started)
      .leftJoin(finished, joinFinished)
      .where(and(eq(started.ownerId, event.ownerId), eq(started.event, "started")));
    if (
      (spent?.tokens ?? 0) + event.reservedTokens >
      resolveUserEntitlements(event.ownerId).aiTokens
    )
      return "AI_QUOTA_EXCEEDED";
    // Cloud model admission is shared across owners and serverless workers.
    // Lock and reserve atomically, never hold a transaction during network IO.
    if (event.provider === "gateway" || event.provider === "google") {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${"ai-rate:" + event.provider + ":" + event.model}))`,
      );
      const [capacity] = await tx
        .select({
          lastStartAgeMs: sql<
            number | null
          >`extract(epoch from (clock_timestamp() - max(${started.createdAt}))) * 1000`.mapWith(
            (v) => (v == null ? null : Number(v)),
          ),
          active:
            sql<number>`count(*) filter (where ${finished.event} is null and ${started.createdAt} >= clock_timestamp() - ${defaultCloudRateLimit.staleCallMs} * interval '1 millisecond')`.mapWith(
              Number,
            ),
          lastRejectionAgeMs: sql<
            number | null
          >`extract(epoch from (clock_timestamp() - max(${finished.createdAt}) filter (where ${finished.outcome} = 'rate_limited'))) * 1000`.mapWith(
            (v) => (v == null ? null : Number(v)),
          ),
          retryNotBeforeDelayMs: sql<
            number | null
          >`extract(epoch from (max(${finished.retryNotBefore}) - clock_timestamp())) * 1000`.mapWith(
            (v) => (v == null ? null : Number(v)),
          ),
        })
        .from(started)
        .leftJoin(finished, joinFinished)
        .where(
          and(
            eq(started.provider, event.provider),
            eq(started.model, event.model),
            eq(started.event, "started"),
            gte(
              started.createdAt,
              new Date(Date.now() - defaultCloudRateLimit.staleCallMs - 3_600_000),
            ),
          ),
        );
      const waitMs = capacity ? rateLimitWaitMs(capacity) : 0;
      if (waitMs > 0)
        return {
          code: "AI_RATE_LIMITED" as const,
          retryAfterSeconds: Math.min(3600, Math.max(1, Math.ceil(waitMs / 1000))),
        };
    }
    await tx
      .insert(aiUsageEvent)
      .values({ ...event, event: "started", createdAt: sql`clock_timestamp()` });
    return "reserved";
  });
}
export async function finishUserAiCall(
  db: Db,
  event: AiUsageStart,
  result: {
    outcome: "success" | "error" | "canceled" | "timeout" | "rate_limited";
    inputTokens: number | null;
    outputTokens: number | null;
    elapsedMs: number;
    retryNotBefore?: Date;
  },
) {
  // Unknown token counts conservatively keep the reserved ceiling charged, never invent actual tokens.
  const measured = event.operation.startsWith("embedding.")
    ? result.inputTokens
    : result.inputTokens !== null && result.outputTokens !== null
      ? result.inputTokens + result.outputTokens
      : null;
  await db
    .insert(aiUsageEvent)
    .values({
      ...event,
      event: "finished",
      ...result,
      // An explicit provider HTTP 429 incurred no inference charge; token counts stay unknown.
      chargedTokens: result.outcome === "rate_limited" ? 0 : (measured ?? event.reservedTokens),
    })
    .onConflictDoNothing({ target: [aiUsageEvent.callId, aiUsageEvent.event] });
}
type Counts = {
  calls: number;
  inputTokens: number | null;
  outputTokens: number | null;
  embeddingTokens: number | null;
};
const sumNullable = (a: number | null, b: number | null) =>
  a === null ? b : b === null ? a : a + b;
function mergeCounts(a: Counts, b: Counts) {
  a.calls += b.calls;
  a.inputTokens = sumNullable(a.inputTokens, b.inputTokens);
  a.outputTokens = sumNullable(a.outputTokens, b.outputTokens);
  a.embeddingTokens = sumNullable(a.embeddingTokens, b.embeddingTokens);
}
const emptyCounts = (): Counts => ({
  calls: 0,
  inputTokens: null,
  outputTokens: null,
  embeddingTokens: null,
});
export async function getUserAiUsage(db: Db, ownerId: string) {
  // Database grouping avoids fetching the whole lifetime ledger into application memory.
  const groups = await db
    .select({
      provider: started.provider,
      model: started.model,
      operation: started.operation,
      module: started.module,
      calls: sql<number>`count(*)`.mapWith(Number),
      successful: sql<number>`count(*) filter (where ${finished.outcome}='success')`.mapWith(
        Number,
      ),
      failed:
        sql<number>`count(*) filter (where ${finished.event} is not null and ${finished.outcome}<>'success')`.mapWith(
          Number,
        ),
      pending: sql<number>`count(*) filter (where ${finished.event} is null)`.mapWith(Number),
      known:
        sql<number>`count(*) filter (where ${finished.inputTokens} is not null or ${finished.outputTokens} is not null)`.mapWith(
          Number,
        ),
      unknown:
        sql<number>`count(*) filter (where ${finished.event} is not null and ${finished.inputTokens} is null and ${finished.outputTokens} is null)`.mapWith(
          Number,
        ),
      input: sql<number | null>`sum(${finished.inputTokens})`.mapWith((v) =>
        v === null ? null : Number(v),
      ),
      output: sql<number | null>`sum(${finished.outputTokens})`.mapWith((v) =>
        v === null ? null : Number(v),
      ),
      elapsed: sql<number>`coalesce(sum(${finished.elapsedMs}),0)`.mapWith(Number),
      charged: sql<number>`coalesce(sum(${finished.chargedTokens}),0)`.mapWith(Number),
      reserved:
        sql<number>`coalesce(sum(${started.reservedTokens}) filter(where ${finished.event} is null),0)`.mapWith(
          Number,
        ),
    })
    .from(started)
    .leftJoin(finished, joinFinished)
    .where(and(eq(started.ownerId, ownerId), eq(started.event, "started")))
    .groupBy(started.provider, started.model, started.operation, started.module);
  const total = emptyCounts();
  let successful = 0,
    failed = 0,
    pending = 0,
    knownTokenCalls = 0,
    unknownTokenCalls = 0,
    elapsedMs = 0,
    chargedTokens = 0,
    reservedTokens = 0;
  const models = new Map<string, Counts & { provider: string; model: string }>();
  const operations = new Map<
    string,
    Counts & { operation: string; chargedTokens: number; reservedTokens: number }
  >(
    ["document_processing", "embedding", "search", "summarization", "chat", "ocr"].map(
      (operation) => [
        operation,
        { ...emptyCounts(), operation, chargedTokens: 0, reservedTokens: 0 },
      ],
    ),
  );
  const byModelPurpose = [];
  const modules = new Map<
    string,
    Counts & { module: string; chargedTokens: number; reservedTokens: number }
  >();
  for (const g of groups) {
    const embedding = g.operation.startsWith("embedding.");
    const counts = {
      calls: g.calls,
      inputTokens: embedding ? null : g.input,
      outputTokens: embedding ? null : g.output,
      embeddingTokens: embedding ? g.input : null,
    };
    mergeCounts(total, counts);
    successful += g.successful;
    failed += g.failed;
    pending += g.pending;
    knownTokenCalls += g.known;
    unknownTokenCalls += g.unknown;
    elapsedMs += g.elapsed;
    chargedTokens += g.charged;
    reservedTokens += g.reserved;
    const key = JSON.stringify([g.provider, g.model]);
    const m = models.get(key) ?? { ...emptyCounts(), provider: g.provider, model: g.model };
    mergeCounts(m, counts);
    models.set(key, m);
    const category =
      g.operation === "embedding.search"
        ? "search"
        : embedding
          ? "embedding"
          : g.operation === "document.summary"
            ? "summarization"
            : g.operation === "document.ocr"
              ? "ocr"
              : g.operation === "assistant.chat"
                ? "chat"
                : "document_processing";
    byModelPurpose.push({
      ...counts,
      provider: g.provider,
      model: g.model,
      module: g.module,
      operation: g.operation,
      chargedTokens: g.charged,
      reservedTokens: g.reserved,
      successful: g.successful,
      failed: g.failed,
      pending: g.pending,
    });
    const m2 = modules.get(g.module) ?? {
      ...emptyCounts(),
      module: g.module,
      chargedTokens: 0,
      reservedTokens: 0,
    };
    mergeCounts(m2, counts);
    m2.chargedTokens += g.charged;
    m2.reservedTokens += g.reserved;
    modules.set(g.module, m2);
    const o = operations.get(category) ?? {
      ...emptyCounts(),
      operation: category,
      chargedTokens: 0,
      reservedTokens: 0,
    };
    mergeCounts(o, counts);
    o.chargedTokens += g.charged;
    o.reservedTokens += g.reserved;
    operations.set(category, o);
  }
  return {
    period: "all_time" as const,
    ...total,
    successful,
    failed,
    pending,
    knownTokenCalls,
    unknownTokenCalls,
    elapsedMs,
    allowanceTokens: resolveUserEntitlements(ownerId).aiTokens,
    chargedTokens,
    reservedTokens,
    remainingTokens: Math.max(
      0,
      resolveUserEntitlements(ownerId).aiTokens - chargedTokens - reservedTokens,
    ),
    byModel: [...models.values()],
    byModule: [...modules.values()],
    byModelPurpose,
    byOperation: [...operations.values()],
  };
}

/** Owner-scoped, content-free usage for a batch of import workflows. */
export async function getUserWorkflowAiUsage(db: Db, ownerId: string, workflowIds: string[]) {
  if (workflowIds.length === 0) return [];
  const rows = await db
    .select({
      itemId: started.itemId,
      provider: started.provider,
      model: started.model,
      operation: started.operation,
      module: started.module,
      calls: sql<number>`count(*)`.mapWith(Number),
      input: sql<number | null>`sum(${finished.inputTokens})`.mapWith((v) =>
        v == null ? null : Number(v),
      ),
      output: sql<number | null>`sum(${finished.outputTokens})`.mapWith((v) =>
        v == null ? null : Number(v),
      ),
    })
    .from(started)
    .leftJoin(finished, joinFinished)
    .where(
      and(
        eq(started.ownerId, ownerId),
        eq(started.event, "started"),
        inArray(started.workflowId, workflowIds),
      ),
    )
    .groupBy(started.itemId, started.provider, started.model, started.operation, started.module);
  return rows.map(({ input, output, ...row }) => ({
    ...row,
    inputTokens: row.operation.startsWith("embedding.") ? null : input,
    outputTokens: row.operation.startsWith("embedding.") ? null : output,
    embeddingTokens: row.operation.startsWith("embedding.") ? input : null,
  }));
}
