import type { Db } from "@timestate/packages-db";
import { queueProbeResult } from "@timestate/packages-db";
import { eq } from "drizzle-orm";
import type { ProbeJobResult } from "./queue-jobs.probe.schema.js";

export type ProbeResultRow = {
  runId: string;
  jobId: string;
  messageDigest: string;
  completedAt: Date;
  result: ProbeJobResult;
};

export async function findProbeResultByRunId(
  db: Db,
  runId: string,
): Promise<ProbeResultRow | undefined> {
  const row = await db
    .select()
    .from(queueProbeResult)
    .where(eq(queueProbeResult.runId, runId))
    .limit(1);
  const first = row[0];
  if (!first) {
    return undefined;
  }
  return {
    runId: first.runId,
    jobId: first.jobId,
    messageDigest: first.messageDigest,
    completedAt: first.completedAt,
    result: first.result as ProbeJobResult,
  };
}

export async function insertProbeResult(db: Db, row: ProbeResultRow): Promise<boolean> {
  const inserted = await db
    .insert(queueProbeResult)
    .values({
      runId: row.runId,
      jobId: row.jobId,
      messageDigest: row.messageDigest,
      completedAt: row.completedAt,
      result: row.result,
    })
    .onConflictDoNothing({ target: queueProbeResult.runId })
    .returning({ runId: queueProbeResult.runId });
  return inserted.length > 0;
}
