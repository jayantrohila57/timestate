/** History is not a second unconditional uploader refresh loop. */
type HistoryBatch = {
  items: readonly { status: string; uploadStatus: string; updatedAt: string }[];
};
export function historyRefetchInterval(
  batches: readonly HistoryBatch[] | undefined,
  failed: boolean,
  activeInterval = 5000,
  now = Date.now(),
): number | false {
  if (failed) return 15_000;
  const active = batches?.some((batch) =>
    batch.items.some(
      (item) =>
        item.status === "queued" ||
        item.status === "running" ||
        (item.status === "waiting_upload" &&
          ["initiated", "uploading"].includes(item.uploadStatus) &&
          now - Date.parse(item.updatedAt) < 120_000),
    ),
  );
  return active ? activeInterval : false;
}
