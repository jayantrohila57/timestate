/** Bounded owner-local refresh scheduling; the host adapter supplies authoritative observations. */
export type UploaderRefreshMode = "active" | "full";
type Activity = { active: boolean; loaded: boolean; connected: boolean };
const EVENT_WINDOW_MS = 1250;
const TICK_MS = 2500;
const RECOVERY_MS = 60_000;
const mergeMode = (previous: UploaderRefreshMode | undefined, next: UploaderRefreshMode) =>
  previous === "full" || next === "full" ? "full" : "active";

export function createUploaderSyncScheduler(options: {
  refresh: (mode: UploaderRefreshMode) => Promise<boolean>;
  activity: () => Activity;
  visible: () => boolean;
  online: () => boolean;
  now?: () => number;
}) {
  const now = options.now ?? Date.now;
  let disposed = false;
  let inFlight = false;
  let streamConnected = false;
  let failures = 0;
  let latestSync = -Infinity;
  let latestFull = -Infinity;
  let pending: UploaderRefreshMode | undefined;
  let eventTimer: ReturnType<typeof setTimeout> | undefined;

  function schedule(mode: UploaderRefreshMode) {
    if (disposed) return;
    pending = mergeMode(pending, mode);
    // Fixed window, not debounce: sustained progress cannot postpone refresh indefinitely.
    if (inFlight || eventTimer !== undefined || !options.online()) return;
    eventTimer = setTimeout(
      () => {
        eventTimer = undefined;
        const next = pending;
        pending = undefined;
        if (next) void run(next);
      },
      failures ? Math.min(30_000, EVENT_WINDOW_MS * 2 ** Math.min(failures, 5)) : EVENT_WINDOW_MS,
    );
  }

  async function run(mode: UploaderRefreshMode) {
    if (disposed || !options.online()) return;
    if (inFlight) {
      pending = mergeMode(pending, mode);
      return;
    }
    if (!(options.visible() || options.activity().active)) return;
    inFlight = true;
    latestSync = now();
    if (mode === "full") latestFull = latestSync;
    try {
      failures = (await options.refresh(mode)) ? 0 : failures + 1;
    } catch {
      failures++;
    } finally {
      inFlight = false;
      if (!disposed && pending) schedule(pending);
    }
  }

  function tick() {
    if (disposed || inFlight || eventTimer !== undefined || !options.online()) return;
    const state = options.activity();
    const visible = options.visible();
    if (!(visible || state.active)) return;
    const instant = now();
    if (failures || !state.loaded || !state.connected) {
      const delay = Math.min(30_000, TICK_MS * 2 ** Math.min(failures, 4));
      if (instant - latestSync >= delay) void run("full");
      return;
    }
    if (visible && instant - latestFull >= RECOVERY_MS) {
      void run("full");
      return;
    }
    const activeDelay = visible ? (streamConnected ? 5000 : TICK_MS) : 15_000;
    if (state.active && instant - latestSync >= activeDelay) void run("active");
  }

  const timer = setInterval(tick, TICK_MS);
  void run("full");
  return {
    signalChange() {
      if (options.visible() || options.activity().active)
        schedule(options.activity().active ? "active" : "full");
    },
    signalRecovery() {
      if (options.visible()) schedule("full");
    },
    streamStatus(status: boolean) {
      const reconnected = status && !streamConnected;
      streamConnected = status;
      if (reconnected && now() - latestFull >= TICK_MS) schedule("full");
    },
    dispose() {
      disposed = true;
      pending = undefined;
      clearInterval(timer);
      if (eventTimer !== undefined) clearTimeout(eventTimer);
      eventTimer = undefined;
    },
  };
}
