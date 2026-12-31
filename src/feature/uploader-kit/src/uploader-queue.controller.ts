import type {
  UploaderAdapter,
  UploaderBatch,
  UploaderFeedback,
  UploaderItem,
  UploaderLimits,
  UploaderOperation,
  UploaderQueueIssue,
  UploaderQueueState,
  UploaderTransfer,
} from "./uploader-queue.types.js";

import { createStore } from "zustand/vanilla";

import { createUploaderSyncScheduler, type UploaderRefreshMode } from "./uploader-queue.sync.js";

export const defaultUploaderLimits = { maxFiles: 20, maxBytesPerFile: 10 * 1024 * 1024 };
const activeItem = (item: UploaderItem) =>
  item.status === "waiting_upload" ||
  item.status === "queued" ||
  item.status === "running" ||
  item.status === "waiting_processing";
const transferable = (item: UploaderItem) =>
  item.status === "waiting_upload" && ["initiated", "uploading"].includes(item.uploadStatus);
export const hasBrowserTransfer = (state: UploaderQueueState) =>
  state.starting || Object.values(state.transfers).some((transfer) => transfer.status !== "failed");
export const isProcessingStarted = (batch: UploaderBatch) =>
  Boolean(batch.processingStartedAt) ||
  batch.processingStarted === true ||
  batch.items.some(
    (item) =>
      ["queued", "running", "completed", "needs_password"].includes(item.status) ||
      ["metadata", "extracting", "indexing"].includes(item.stage) ||
      item.journal?.some((entry) => ["metadata", "extracting", "indexing"].includes(entry.stage)),
  );
export function canStartProcessing(batch: UploaderBatch, state: UploaderQueueState) {
  return (
    batch.items.some((i) => i.status === "waiting_processing") &&
    !state.pending[batch.id] &&
    !batch.items.some(
      (i) =>
        state.pending[i.id] ||
        i.status === "waiting_upload" ||
        i.status === "queued" ||
        i.status === "running" ||
        ["pending", "sending"].includes(state.transfers[i.id]?.status ?? ""),
    )
  );
}
export function canViewSummary(batch: UploaderBatch, state: UploaderQueueState) {
  return !(
    state.pending[batch.id] ||
    batch.items.some(
      (i) =>
        state.pending[i.id] ||
        i.status === "waiting_processing" ||
        i.status === "waiting_upload" ||
        i.status === "queued" ||
        i.status === "running" ||
        ["pending", "sending"].includes(state.transfers[i.id]?.status ?? ""),
    )
  );
}
export const isLocaleSwitchUnsafe = (state: UploaderQueueState) =>
  Boolean(
    state.draft.length ||
      state.refreshing ||
      hasBrowserTransfer(state) ||
      Object.values(state.pending).some(Boolean) ||
      state.batches.some((b) =>
        b.items.some((i) => ["waiting_upload", "queued", "running"].includes(i.status)),
      ),
  );
export const hasBackendWork = (state: UploaderQueueState) =>
  state.batches.some((batch) => batch.items.some(activeItem));

function accepted(file: File, accept?: string) {
  if (!accept?.trim()) return true;
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  return accept.split(",").some((raw) => {
    const rule = raw.trim().toLowerCase();
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return mime.startsWith(rule.slice(0, -1));
    return mime === rule;
  });
}
function validate(file: File, count: number, limits: UploaderLimits): UploaderQueueIssue | null {
  if (count >= limits.maxFiles) return "too_many_files";
  if (file.size === 0) return "empty_file";
  if (file.size > limits.maxBytesPerFile) return "file_too_large";
  if (!accepted(file, limits.accept)) return "file_type";
  return null;
}
function mergeBatch(previous: UploaderBatch | undefined, incoming: UploaderBatch) {
  if (!previous) return incoming;
  const earlier = new Map(previous.items.map((item) => [item.id, item]));
  let stale = false;
  const items = incoming.items.map((item) => {
    const old = earlier.get(item.id);
    // Upload IDs are immutable. A later response cannot resurrect an upload already known
    // to be terminal, even if two server observations share the same workflow timestamp.
    if (
      old &&
      (old.updatedAt > item.updatedAt ||
        (old.uploadId === item.uploadId && !transferable(old) && transferable(item)))
    ) {
      stale = true;
      return old;
    }
    return item;
  });
  return { ...(stale ? previous : incoming), items };
}
export function createUploaderQueue(
  adapter: UploaderAdapter,
  limits: UploaderLimits = defaultUploaderLimits,
  recoveryScope?: string,
  onFeedback?: (event: UploaderFeedback) => void,
) {
  const dismissedKey = recoveryScope
    ? `uploader-queue:dismissed:v1:${encodeURIComponent(recoveryScope)}`
    : undefined;
  function readDismissed(): Set<string> | undefined {
    if (!dismissedKey || typeof window === "undefined") return undefined;
    try {
      const raw: unknown = JSON.parse(window.localStorage.getItem(dismissedKey) ?? "[]");
      return new Set(
        Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : [],
      );
    } catch {
      return undefined;
    }
  }
  let dismissed = readDismissed() ?? new Set<string>();
  function setDismissed(id: string, value: boolean) {
    // A summary acknowledgement is a presentation preference, not a server mutation.
    dismissed = readDismissed() ?? dismissed;
    if (value) dismissed.add(id);
    else dismissed.delete(id);
    if (!dismissedKey || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(dismissedKey, JSON.stringify([...dismissed]));
    } catch {
      // Storage can be unavailable; keep the current conversation reset in memory.
    }
  }
  const store = createStore<UploaderQueueState>(() => ({
    conversationBatchId: null,
    summaryBatchId: null,
    scrollRequest: null,
    deferredPasswordIds: {},
    refreshing: false,
    lastRefreshedAt: null,
    draft: [],
    preflight: {},
    batches: [],
    transfers: {},
    issues: [],
    starting: false,
    connected: false,
    loaded: false,
    problem: null,
    pending: {},
    pendingOperations: {},
  }));
  const files = new Map<string, File>();
  const draftPasswords = new Map<string, string>();
  const itemPasswords = new Map<string, string>();
  const inspections = new Map<string, AbortController>();
  const running = new Map<string, AbortController>();
  const canceled = new Set<string>();
  const actionControllers = new Map<string, AbortController>();
  let createController: AbortController | undefined;
  let refreshController: AbortController | undefined;
  let refreshPromise: Promise<boolean> | undefined;
  let trailingRefresh: Promise<boolean> | undefined;
  let trailingMode: UploaderRefreshMode = "active";
  let connectionGeneration = 0;
  let createKey: string | undefined;
  let hydratedConversation = false;
  const emitted = new Set<string>();
  const emit = (event: UploaderFeedback) => {
    try {
      onFeedback?.(event);
    } catch {
      /* Feedback must never change queue outcomes. */
    }
  };
  const notice = (event: Omit<UploaderFeedback, "phase">, dedupe = false) => {
    if (dedupe && emitted.has(event.key)) return;
    if (dedupe) emitted.add(event.key);
    emit({ ...event, phase: "notice" });
  };
  const feedback = (kind: UploaderOperation, name?: string) => {
    const key = crypto.randomUUID();
    emit({ kind, key, phase: "begin", ...(name ? { name } : {}) });
    return (outcome: NonNullable<UploaderFeedback["outcome"]>, reason?: string) =>
      emit({
        kind,
        key,
        phase: "finish",
        outcome,
        ...(name ? { name } : {}),
        ...(reason ? { reason } : {}),
      });
  };
  const uploadSettled = (b: UploaderBatch) =>
    b.items.length > 0 &&
    b.items.every(
      (i) =>
        ["completed", "failed", "canceled"].includes(i.uploadStatus) ||
        ["failed", "blocked", "canceled"].includes(i.status),
    );
  const processingSettled = (b: UploaderBatch) =>
    isProcessingStarted(b) &&
    b.items.length > 0 &&
    b.items.every((i) =>
      ["completed", "failed", "blocked", "needs_password", "canceled"].includes(i.status),
    );
  function reportTransitions(previous: UploaderBatch, next: UploaderBatch) {
    const previousById = new Map(previous.items.map((i) => [i.id, i]));
    for (const item of next.items) {
      const old = previousById.get(item.id);
      if (!old) continue;
      const review =
        item.status === "completed" &&
        ["CLASSIFICATION_REVIEW", "CLASSIFICATION_UNAVAILABLE"].includes(
          item.classificationReason ?? "",
        );
      const previousReview =
        old.status === "completed" &&
        ["CLASSIFICATION_REVIEW", "CLASSIFICATION_UNAVAILABLE"].includes(
          old.classificationReason ?? "",
        );
      if (
        !actionControllers.has(item.id) &&
        (["failed", "blocked", "needs_password"].includes(item.status) || review) &&
        (old.status !== item.status ||
          old.attempts !== item.attempts ||
          old.reasonCode !== item.reasonCode ||
          review !== previousReview)
      ) {
        notice(
          {
            kind: "fileIssue",
            key: `file:${item.id}:${item.attempts}:${item.status}:${item.reasonCode}:${review}`,
            outcome:
              item.status === "failed"
                ? "error"
                : item.status === "needs_password" || review
                  ? "attention"
                  : "failed",
            name: item.fileName,
            reason: item.reasonCode ?? item.classificationReason ?? item.status,
          },
          true,
        );
      }
    }
    if (!uploadSettled(previous) && uploadSettled(next)) {
      const count = next.items.filter((i) => i.uploadStatus === "completed").length;
      notice(
        {
          kind: "uploadComplete",
          key: `upload:${next.id}:${next.items.map((i) => i.uploadStatus).join(",")}`,
          outcome: count === next.items.length ? "success" : "failed",
          count,
          total: next.items.length,
        },
        true,
      );
    }
    if (!processingSettled(previous) && processingSettled(next)) {
      const count = next.items.filter(
        (i) =>
          i.status === "completed" &&
          !["CLASSIFICATION_REVIEW", "CLASSIFICATION_UNAVAILABLE"].includes(
            i.classificationReason ?? "",
          ),
      ).length;
      notice(
        {
          kind: "processingComplete",
          key: `processing:${next.id}:${next.items
            .map((i) => `${i.id}:${i.attempts}:${i.status}:${i.classificationReason}`)
            .sort()
            .join("|")}`,
          outcome:
            count === next.items.length
              ? "success"
              : next.items.filter((i) => i.status === "needs_password").length + count ===
                  next.items.length
                ? "attention"
                : "failed",
          ...(next.items.some((i) => i.status === "needs_password")
            ? { reason: "needs_password" }
            : {}),
          count,
          total: next.items.length,
        },
        true,
      );
    }
  }

  function upsert(incoming: readonly UploaderBatch[]) {
    const state = store.getState();
    const byId = new Map(state.batches.map((batch) => [batch.id, batch]));
    for (const batch of incoming) {
      const previous = byId.get(batch.id);
      const merged = mergeBatch(previous, batch);
      if (previous && hydratedConversation) reportTransitions(previous, merged);
      byId.set(batch.id, merged);
    }
    const batches = [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const transfers = { ...state.transfers };
    const deferredPasswordIds = Object.fromEntries(
      Object.entries(state.deferredPasswordIds).filter(([id]) =>
        batches.some((batch) =>
          batch.items.some((item) => item.id === id && item.status === "needs_password"),
        ),
      ),
    );
    const terminal = new Set<string>();
    for (const batch of batches) {
      for (const item of batch.items) {
        if (transferable(item)) continue;
        // The server has already finalized/canceled/failed this upload, or entered durable
        // processing. A lost local response must never mask that authoritative state.
        if (transfers[item.id] || files.has(item.id) || running.has(item.id)) terminal.add(item.id);
        delete transfers[item.id];
      }
    }
    // Publish both pieces atomically so the Trace and beforeunload guard cannot disagree.
    store.setState({
      batches,
      transfers,
      deferredPasswordIds,
      connected: true,
      loaded: true,
      ...(!(hydratedConversation || state.conversationBatchId)
        ? {
            conversationBatchId:
              batches.find(
                (b) =>
                  b.items.some(activeItem) ||
                  (!dismissed.has(b.id) && b.items.some((i) => i.status === "needs_password")),
              )?.id ?? null,
          }
        : {}),
    });
    hydratedConversation = true;
    for (const batch of batches)
      for (const item of batch.items) {
        if (item.status === "needs_password" && !actionControllers.has(item.id)) {
          const password = itemPasswords.get(item.id);
          itemPasswords.delete(item.id);
          if (password && !canceled.has(item.id)) void submitPassword(batch.id, item.id, password);
        } else if (["completed", "failed", "blocked", "canceled"].includes(item.status))
          itemPasswords.delete(item.id);
      }
    for (const id of terminal) {
      files.delete(id);
      // Stops only the local request chain; never sends a server cancellation for a finalized upload.
      running.get(id)?.abort();
    }
  }
  function updateTransfer(id: string, transfer: UploaderTransfer | null) {
    store.setState((state) => {
      const transfers = { ...state.transfers };
      if (transfer) transfers[id] = transfer;
      else delete transfers[id];
      return { transfers };
    });
  }
  function getItem(batchId: string, id: string) {
    return store
      .getState()
      .batches.find((batch) => batch.id === batchId)
      ?.items.find((item) => item.id === id);
  }
  function addFiles(incoming: Iterable<File>) {
    const current = store.getState();
    if (current.starting) return;
    if (current.conversationBatchId) {
      const batch = current.batches.find((b) => b.id === current.conversationBatchId);
      if (
        hasBrowserTransfer(current) ||
        batch?.items.some((i) => i.status === "queued" || i.status === "running")
      )
        return;
      newConversation();
    }
    store.setState((state) => {
      if (state.starting) return state;
      const draft = [...state.draft];
      const issues: UploaderQueueState["issues"][number][] = [];
      for (const file of incoming) {
        const code = validate(file, draft.length, limits);
        if (code) issues.push({ id: crypto.randomUUID(), name: file.name, code });
        else
          draft.push({
            id: crypto.randomUUID(),
            file,
            ...(adapter.inspectFile ? { inspection: "checking" as const } : {}),
          });
      }
      if (draft.length !== state.draft.length) createKey = undefined;
      return { draft, issues };
    });
    const issues = store.getState().issues;
    const singleIssue = issues.length === 1 ? issues[0] : undefined;
    if (issues.length)
      notice({
        kind: "selectionIssue",
        key: crypto.randomUUID(),
        outcome: "failed",
        count: issues.length,
        ...(singleIssue ? { name: singleIssue.name, reason: singleIssue.code } : {}),
      });
    for (const entry of store.getState().draft) {
      if (entry.inspection !== "checking" || inspections.has(entry.id) || !adapter.inspectFile)
        continue;
      const controller = new AbortController();
      inspections.set(entry.id, controller);
      void Promise.resolve()
        .then(() => adapter.inspectFile?.(entry.file, controller.signal))
        .then((result) =>
          result === "encrypted" || result === "unencrypted" ? result : ("unknown" as const),
        )
        .catch(() => "unknown" as const)
        .then((inspection) => {
          if (controller.signal.aborted) return;
          store.setState((state) => ({
            draft: state.draft.map((d) => (d.id === entry.id ? { ...d, inspection } : d)),
          }));
        })
        .finally(() => {
          if (inspections.get(entry.id) === controller) inspections.delete(entry.id);
        });
    }
  }
  function setDraftPassword(id: string, password: string) {
    if (
      store.getState().starting ||
      store.getState().draft.find((d) => d.id === id)?.inspection !== "encrypted"
    )
      return;
    if (password) draftPasswords.set(id, password.slice(0, 256));
    else draftPasswords.delete(id);
  }
  function hasDraftPassword(id: string) {
    return draftPasswords.has(id);
  }

  function removeFile(id: string) {
    if (store.getState().starting) return;
    const draft = store.getState().draft.find((entry) => entry.id === id);
    if (!draft) return;
    inspections.get(id)?.abort();
    inspections.delete(id);
    draftPasswords.delete(id);
    createKey = undefined;
    store.setState((state) => ({ draft: state.draft.filter((entry) => entry.id !== id) }));
    notice({ kind: "removed", key: id, outcome: "success", name: draft.file.name });
  }
  async function performRefresh(mode: UploaderRefreshMode): Promise<boolean> {
    const controller = new AbortController();
    refreshController = controller;
    try {
      const state = store.getState();
      const known = state.batches.filter((batch) => batch.items.some(activeItem));
      const selected = state.batches.find((batch) => batch.id === state.conversationBatchId);
      // An active batch is cheaper and more current than repeatedly fetching all history pages.
      // If there is no active batch, an SSE hint may describe a new import from another tab.
      const list =
        mode === "active" && known.length
          ? await Promise.all(
              [
                ...new Set([...known, ...(selected ? [selected] : [])].map((batch) => batch.id)),
              ].map((id) => adapter.getBatch(id, controller.signal)),
            )
          : await adapter.listBatches(controller.signal);
      if (!controller.signal.aborted) {
        upsert(list);
        const ids = new Set(list.map((batch) => batch.id));
        const omitted = store
          .getState()
          .batches.filter(
            (batch) =>
              !ids.has(batch.id) &&
              (batch.id === store.getState().conversationBatchId || batch.items.some(activeItem)),
          );
        const results = await Promise.allSettled(
          omitted.map((batch) => adapter.getBatch(batch.id, controller.signal)),
        );
        if (controller.signal.aborted) return false;
        upsert(results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])));
        if (
          results.some(
            (result, index) =>
              result.status === "rejected" &&
              omitted[index]?.id === store.getState().conversationBatchId,
          )
        )
          throw Error("Selected import refresh failed");
        store.setState((state) => ({
          problem: state.problem === "refresh_failed" ? null : state.problem,
        }));
        return true;
      }
      return false;
    } catch {
      if (!controller.signal.aborted)
        store.setState({ connected: false, problem: "refresh_failed", loaded: true });
      return false;
    } finally {
      if (refreshController === controller) refreshController = undefined;
    }
  }
  function launchRefresh(mode: UploaderRefreshMode) {
    const task = performRefresh(mode).finally(() => {
      if (refreshPromise === task) refreshPromise = undefined;
    });
    refreshPromise = task;
    return task;
  }
  function refresh(mode: UploaderRefreshMode = "full") {
    if (!refreshPromise) return launchRefresh(mode);
    if (mode === "full") trailingMode = "full";
    if (!trailingRefresh) {
      const generation = connectionGeneration;
      const trailing = refreshPromise.then(() => {
        if (trailingRefresh === trailing) trailingRefresh = undefined;
        if (generation !== connectionGeneration) return false;
        const nextMode = trailingMode;
        trailingMode = "active";
        return launchRefresh(nextMode);
      });
      trailingRefresh = trailing;
    }
    return trailingRefresh;
  }
  async function refreshNow() {
    if (store.getState().refreshing) return;
    store.setState({ refreshing: true });
    const finish = feedback("refresh");
    try {
      if (await refresh()) {
        store.setState({ lastRefreshedAt: new Date().toISOString() });
        finish("success");
      } else finish("error", "refresh_failed");
    } finally {
      store.setState({ refreshing: false });
    }
  }
  async function transfer(batchId: string, item: UploaderItem, file: File, announceFailure = true) {
    if (running.has(item.id) || canceled.has(item.id)) return false;
    const latest = getItem(batchId, item.id) ?? item;
    if (!transferable(latest)) {
      updateTransfer(item.id, null);
      files.delete(item.id);
      return latest.uploadStatus === "completed";
    }
    const controller = new AbortController();
    running.set(item.id, controller);
    updateTransfer(item.id, { status: "sending", receivedBytes: latest.receivedBytes });
    try {
      const batch = await adapter.transfer({
        batchId,
        item: latest,
        file,
        signal: controller.signal,
        onProgress(receivedBytes) {
          if (controller.signal.aborted || !Number.isFinite(receivedBytes)) return;
          const previous = store.getState().transfers[item.id];
          if (!previous) return;
          updateTransfer(item.id, {
            status: "sending",
            receivedBytes: Math.max(
              previous.receivedBytes,
              Math.min(latest.totalBytes, Math.max(0, receivedBytes)),
            ),
          });
        },
      });
      if (!controller.signal.aborted) {
        upsert([batch]);
        const updated = getItem(batchId, item.id);
        if (updated && transferable(updated)) {
          itemPasswords.delete(item.id);
          updateTransfer(item.id, { status: "failed", receivedBytes: updated.receivedBytes });
          if (announceFailure)
            notice({
              kind: "fileIssue",
              key: crypto.randomUUID(),
              outcome: "error",
              name: latest.fileName,
              reason: "transfer_failed",
            });
          return false;
        } else {
          updateTransfer(item.id, null);
          files.delete(item.id);
          return updated?.uploadStatus === "completed";
        }
      }
      return getItem(batchId, item.id)?.uploadStatus === "completed";
    } catch {
      if (!controller.signal.aborted) {
        const authoritative = getItem(batchId, item.id);
        if (authoritative && !transferable(authoritative)) {
          updateTransfer(item.id, null);
          files.delete(item.id);
          return authoritative.uploadStatus === "completed";
        } else {
          const acknowledged =
            store.getState().transfers[item.id]?.receivedBytes ?? latest.receivedBytes;
          itemPasswords.delete(item.id);
          updateTransfer(item.id, { status: "failed", receivedBytes: acknowledged });
          if (announceFailure)
            notice({
              kind: "fileIssue",
              key: crypto.randomUUID(),
              outcome: "error",
              name: latest.fileName,
              reason: "transfer_failed",
            });
          void refresh();
        }
      }
      return false;
    } finally {
      running.delete(item.id);
    }
  }
  async function start() {
    const state = store.getState();
    if (
      createController ||
      state.starting ||
      hasBrowserTransfer(state) ||
      !state.draft.length ||
      state.draft.some((d) => d.inspection === "checking")
    )
      return;
    const draft = [...state.draft];
    const controller = new AbortController();
    createController = controller;
    createKey ??= crypto.randomUUID();
    store.setState({ starting: true, problem: null, issues: [] });
    const finish = feedback("start");
    let registered = false;
    try {
      const { batch, assignments } = await adapter.createBatch({
        files: draft,
        idempotencyKey: createKey,
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        finish("aborted");
        return;
      }
      const items = new Map(batch.items.map((item) => [item.id, item]));
      const entries = draft.map((entry) => ({
        draftId: entry.id,
        item: items.get(assignments[entry.id] ?? ""),
      }));
      if (
        entries.some(({ item }) => !item) ||
        new Set(entries.map(({ item }) => item?.id)).size !== draft.length
      ) {
        throw new Error("Incomplete upload assignments");
      }
      for (const { draftId, item } of entries) {
        const password = draftPasswords.get(draftId);
        draftPasswords.delete(draftId);
        if (item && password) itemPasswords.set(item.id, password);
      }
      store.setState((state) => ({
        preflight: {
          ...state.preflight,
          ...Object.fromEntries(
            entries.flatMap(({ draftId, item }) => {
              const entry = draft.find((d) => d.id === draftId);
              return item && entry ? [[item.id, entry.inspection ?? "unknown"]] : [];
            }),
          ),
        },
      }));
      upsert([batch]);
      if (uploadSettled(batch)) {
        const count = batch.items.filter((i) => i.uploadStatus === "completed").length;
        notice(
          {
            kind: "uploadComplete",
            key: `upload:${batch.id}:${batch.items.map((i) => i.uploadStatus).join(",")}`,
            outcome: count === batch.items.length ? "success" : "failed",
            count,
            total: batch.items.length,
          },
          true,
        );
      }
      registered = true;
      finish("success");
      store.setState({ conversationBatchId: batch.id, summaryBatchId: null });
      for (const { draftId, item } of entries) {
        const current = item && getItem(batch.id, item.id);
        const entry = draft.find((candidate) => candidate.id === draftId);
        if (!(current && entry && transferable(current))) continue;
        files.set(current.id, entry.file);
        updateTransfer(current.id, { status: "pending", receivedBytes: current.receivedBytes });
      }
      const consumed = new Set(draft.map((entry) => entry.id));
      store.setState((current) => ({
        draft: current.draft.filter((entry) => !consumed.has(entry.id)),
        starting: false,
      }));
      createKey = undefined;
      // Transfer memory ownership to the per-item map; finished files need not stay referenced
      // by the original batch draft throughout later sequential transfers.
      draft.length = 0;
      // Bounded, sequential bytes; the host may process previous files concurrently server-side.
      for (const { item } of entries) {
        if (controller.signal.aborted) break;
        const file = item && files.get(item.id);
        if (item && file) await transfer(batch.id, item, file);
      }
    } catch {
      draftPasswords.clear();
      if (!controller.signal.aborted) store.setState({ problem: "start_failed" });
      if (!registered) finish(controller.signal.aborted ? "aborted" : "error", "start_failed");
    } finally {
      if (createController === controller) createController = undefined;
      store.setState({ starting: false });
    }
  }
  async function action(
    key: string,
    kind: UploaderOperation,
    fn: (signal: AbortSignal) => Promise<UploaderBatch>,
    item?: UploaderItem,
  ) {
    if (actionControllers.has(key)) return false;
    const controller = new AbortController();
    actionControllers.set(key, controller);
    store.setState((state) => ({
      pending: { ...state.pending, [key]: true },
      pendingOperations: { ...state.pendingOperations, [key]: kind },
      problem: null,
      summaryBatchId: null,
    }));
    const finish = feedback(kind, item?.fileName);
    try {
      const result = await fn(controller.signal);
      if (controller.signal.aborted) {
        finish("aborted");
        return false;
      }
      upsert([result]);
      const updated = item ? getItem(result.id, item.id) : undefined;
      if (
        kind === "password" &&
        (!updated || ["needs_password", "failed", "blocked", "canceled"].includes(updated.status))
      ) {
        finish("failed", updated?.reasonCode ?? "password_invalid");
        return false;
      }
      if (kind === "cancelItem" && updated?.status !== "canceled") {
        store.setState({ problem: "action_failed" });
        finish("failed", "action_failed");
        return false;
      }
      if (
        kind === "cancelBatch" &&
        (result.items.some(activeItem) ||
          !result.items.some((entry) => entry.status === "canceled"))
      ) {
        store.setState({ problem: "action_failed" });
        finish("failed", "action_failed");
        return false;
      }
      finish("success");
      return true;
    } catch {
      if (!controller.signal.aborted) store.setState({ problem: "action_failed" });
      finish(controller.signal.aborted ? "aborted" : "error", "action_failed");
      if (!controller.signal.aborted) void refresh();
      return false;
    } finally {
      actionControllers.delete(key);
      store.setState((state) => {
        const pending = { ...state.pending };
        delete pending[key];
        const pendingOperations = { ...state.pendingOperations };
        delete pendingOperations[key];
        return { pending, pendingOperations };
      });
    }
  }
  async function startProcessing(batchId: string) {
    const state = store.getState();
    const batch = state.batches.find((b) => b.id === batchId);
    if (!(batch && canStartProcessing(batch, state))) return false;
    return action(batchId, "process", (signal) => adapter.startProcessing(batchId, signal));
  }
  function viewSummary(batchId: string) {
    const state = store.getState();
    const batch = state.batches.find((b) => b.id === batchId);
    if (!batch || state.conversationBatchId !== batchId || !canViewSummary(batch, state))
      return false;
    store.setState({ summaryBatchId: batchId });
    return true;
  }
  async function retryItem(batchId: string, id: string) {
    const item = getItem(batchId, id);
    const file = files.get(id);
    if (!item || running.has(id) || actionControllers.has(id) || actionControllers.has(batchId))
      return false;
    if (file && transferable(item)) {
      canceled.delete(id);
      const finish = feedback("retry", item.fileName);
      const success = await transfer(batchId, item, file, false);
      finish(
        success ? "success" : canceled.has(id) ? "aborted" : "error",
        success ? "upload_verified" : "transfer_failed",
      );
      return success;
    }
    if (
      item.uploadStatus !== "completed" ||
      !(
        "failed" === item.status ||
        "blocked" === item.status ||
        (item.status === "completed" && item.classificationReason === "CLASSIFICATION_UNAVAILABLE")
      )
    )
      return false;
    return action(id, "retry", (signal) => adapter.retryItem(batchId, id, signal), item);
  }
  async function resumeItem(batchId: string, id: string, file: File) {
    const item = getItem(batchId, id);
    if (
      !(item && transferable(item)) ||
      running.has(id) ||
      actionControllers.has(id) ||
      actionControllers.has(batchId)
    )
      return false;
    if (file.name !== item.fileName || file.size !== item.totalBytes || validate(file, 0, limits)) {
      store.setState({ problem: "resume_mismatch" });
      notice({
        kind: "resume",
        key: crypto.randomUUID(),
        outcome: "failed",
        name: item.fileName,
        reason: "resume_mismatch",
      });
      return false;
    }
    files.set(id, file);
    canceled.delete(id);
    const finish = feedback("resume", item.fileName);
    const success = await transfer(batchId, item, file, false);
    finish(
      success ? "success" : canceled.has(id) ? "aborted" : "error",
      success ? "upload_verified" : "transfer_failed",
    );
    return success;
  }
  async function cancelItem(batchId: string, id: string) {
    if (actionControllers.has(id) || actionControllers.has(batchId)) return false;
    itemPasswords.delete(id);
    canceled.add(id);
    running.get(id)?.abort();
    const result = await action(
      id,
      "cancelItem",
      (signal) => adapter.cancelItem(batchId, id, signal),
      getItem(batchId, id),
    );
    if (result) {
      updateTransfer(id, null);
      files.delete(id);
    } else {
      canceled.delete(id);
      const previous = store.getState().transfers[id];
      if (previous && getItem(batchId, id)?.status === "waiting_upload")
        updateTransfer(id, { ...previous, status: "failed" });
    }
    return result;
  }
  async function cancelBatch(batchId: string) {
    if (actionControllers.has(batchId)) return false;
    const items = store.getState().batches.find((batch) => batch.id === batchId)?.items ?? [];
    if (items.some((item) => actionControllers.has(item.id))) return false;
    for (const item of items) {
      itemPasswords.delete(item.id);
      canceled.add(item.id);
      running.get(item.id)?.abort();
    }
    const result = await action(batchId, "cancelBatch", (signal) =>
      adapter.cancelBatch(batchId, signal),
    );
    for (const item of items) {
      if (result) {
        updateTransfer(item.id, null);
        files.delete(item.id);
      } else {
        canceled.delete(item.id);
        const previous = store.getState().transfers[item.id];
        if (previous && getItem(batchId, item.id)?.status === "waiting_upload")
          updateTransfer(item.id, { ...previous, status: "failed" });
      }
    }
    return result;
  }
  /** Local presentation only: do not cancel the import or alter the durable status. */
  function setPasswordDeferred(batchId: string, id: string, deferred: boolean) {
    const item = getItem(batchId, id);
    if (
      item?.status !== "needs_password" ||
      actionControllers.has(id) ||
      actionControllers.has(batchId)
    )
      return;
    if (deferred && !store.getState().deferredPasswordIds[id]) {
      itemPasswords.delete(id);
      notice({
        kind: "deferred",
        key: id,
        outcome: "success",
        name: item.fileName,
      });
    }
    store.setState((state) => {
      const next = { ...state.deferredPasswordIds };
      if (deferred) next[id] = true;
      else delete next[id];
      return { deferredPasswordIds: next };
    });
  }
  /** A password is never stored in this store or in mutation/query cache variables. */
  async function submitPassword(batchId: string, id: string, password: string) {
    if (
      getItem(batchId, id)?.status !== "needs_password" ||
      !password ||
      actionControllers.has(batchId)
    )
      return false;
    return action(
      id,
      "password",
      (signal) => adapter.submitPassword(batchId, id, password, signal),
      getItem(batchId, id),
    );
  }
  function requestScroll(step: number, key: string) {
    store.setState((state) => ({
      scrollRequest: { step, key, sequence: (state.scrollRequest?.sequence ?? 0) + 1 },
    }));
  }
  function newConversation() {
    if (hasBrowserTransfer(store.getState())) return;
    const current = store.getState();
    const batch = current.batches.find((b) => b.id === current.conversationBatchId);
    if (batch?.items.some((i) => i.status === "queued" || i.status === "running")) return;
    if (
      batch &&
      current.summaryBatchId === batch.id &&
      canViewSummary(batch, current) &&
      batch.items.some((item) => item.status === "needs_password")
    ) {
      setDismissed(batch.id, true);
    }
    const transfers = { ...current.transfers };
    for (const item of batch?.items ?? []) {
      if (transfers[item.id]?.status === "failed") {
        files.delete(item.id);
        itemPasswords.delete(item.id);
        delete transfers[item.id];
      }
    }
    store.setState({
      conversationBatchId: null,
      summaryBatchId: null,
      scrollRequest: null,
      problem: null,
      issues: [],
      transfers,
    });
  }
  async function showBatch(id: string) {
    const existing = store.getState().batches.find((b) => b.id === id);
    if (existing) {
      setDismissed(id, false);
      store.setState({ conversationBatchId: id, summaryBatchId: null });
      return true;
    }
    if (store.getState().pending[id]) return false;
    const finish = feedback("history");
    const controller = new AbortController();
    actionControllers.set(id, controller);
    store.setState((state) => ({
      pending: { ...state.pending, [id]: true },
      pendingOperations: { ...state.pendingOperations, [id]: "history" },
    }));
    try {
      const result = await adapter.getBatch(id, controller.signal);
      if (controller.signal.aborted) {
        finish("aborted");
        return false;
      }
      upsert([result]);
      setDismissed(id, false);
      store.setState({ conversationBatchId: id, summaryBatchId: null });
      finish("success");
      return true;
    } catch {
      finish(controller.signal.aborted ? "aborted" : "error", "action_failed");
      return false;
    } finally {
      actionControllers.delete(id);
      store.setState((state) => {
        const pending = { ...state.pending },
          pendingOperations = { ...state.pendingOperations };
        delete pending[id];
        delete pendingOperations[id];
        return { pending, pendingOperations };
      });
    }
  }
  function connect() {
    connectionGeneration++;
    const scheduler = createUploaderSyncScheduler({
      refresh,
      activity: () => {
        const state = store.getState();
        return {
          loaded: state.loaded,
          connected: state.connected,
          active:
            hasBrowserTransfer(state) ||
            state.batches.some((b) =>
              b.items.some((i) => i.status === "queued" || i.status === "running"),
            ),
        };
      },
      visible: () => typeof document === "undefined" || document.visibilityState !== "hidden",
      online: () => typeof navigator === "undefined" || navigator.onLine !== false,
    });
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = adapter.subscribe?.(scheduler.signalChange, scheduler.streamStatus);
    } catch {
      /* polling remains authoritative */
    }
    if (typeof window !== "undefined") {
      window.addEventListener("focus", scheduler.signalRecovery);
      window.addEventListener("online", scheduler.signalRecovery);
      document.addEventListener("visibilitychange", scheduler.signalRecovery);
    }
    return () => {
      connectionGeneration++;
      draftPasswords.clear();
      itemPasswords.clear();
      for (const inspection of inspections.values()) inspection.abort();
      inspections.clear();
      scheduler.dispose();
      unsubscribe?.();
      if (typeof window !== "undefined") {
        window.removeEventListener("focus", scheduler.signalRecovery);
        window.removeEventListener("online", scheduler.signalRecovery);
        document.removeEventListener("visibilitychange", scheduler.signalRecovery);
      }
      refreshController?.abort();
      refreshPromise = undefined;
      trailingRefresh = undefined;
      trailingMode = "active";
      createController?.abort();
      for (const controller of running.values()) controller.abort();
      for (const controller of actionControllers.values()) controller.abort();
    };
  }
  return {
    store,
    newConversation,
    requestScroll,
    showBatch,
    startProcessing,
    viewSummary,
    limits,
    addFiles,
    setDraftPassword,
    hasDraftPassword,
    removeFile,
    start,
    refresh,
    refreshNow,
    retryItem,
    resumeItem,
    cancelItem,
    cancelBatch,
    setPasswordDeferred,
    submitPassword,
    connect,
  };
}
export type UploaderQueueController = ReturnType<typeof createUploaderQueue>;
