import { createHash } from "node:crypto";

/** Internal retry and progress states never produce terminal inbox summaries. */
export function isSettledImportStatus(status: string) {
  return ["completed", "failed", "blocked", "needs_password", "canceled"].includes(status);
}

type Item = { id: string; attempts: number; status: string; reasonCode?: string | null };
type Review = { itemId: string; attempt: number };

export function summarizeImportNotification(
  items: readonly Item[],
  reviews: readonly Review[] = [],
) {
  if (!items.length || items.some((item) => !isSettledImportStatus(item.status))) return null;
  const currentReviews = new Set(reviews.map(({ itemId, attempt }) => `${itemId}:${attempt}`));
  const review = (item: Item) =>
    item.status === "completed" && currentReviews.has(`${item.id}:${item.attempts}`);
  const duplicate = (item: Item) =>
    item.status === "completed" && item.reasonCode === "DUPLICATE_REUSED";
  const count = (status: string) => items.filter((item) => item.status === status).length;
  const reviewCount = items.filter(review).length;
  const duplicateCount = items.filter(duplicate).length;
  const completed = count("completed") - reviewCount - duplicateCount;
  const parts = [
    [completed, "completed"],
    [duplicateCount, "duplicates reused"],
    [count("failed"), "failed"],
    [count("blocked") + reviewCount, "need review"],
    [count("needs_password"), "need password"],
    [count("canceled"), "canceled"],
  ]
    .filter(([n]) => n)
    .map(([n, label]) => `${n} ${label}`);
  const fingerprint = createHash("sha256")
    .update(
      items
        .map(
          (item) => `${item.id}:${item.attempts}:${item.status}:${review(item)}:${duplicate(item)}`,
        )
        .sort()
        .join("|"),
    )
    .digest("hex");
  return {
    fingerprint,
    message: `Import results: ${parts.join(", ")}`,
    actionRequired: count("failed") + count("blocked") + count("needs_password") + reviewCount > 0,
  };
}
