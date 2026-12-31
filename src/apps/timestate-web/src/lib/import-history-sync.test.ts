import { afterEach, describe, expect, it, vi } from "vitest";

import { createUploaderSyncScheduler } from "../../../../feature/uploader-kit/src/uploader-queue.sync.js";
import { historyRefetchInterval } from "./import-history-sync";

afterEach(() => vi.useRealTimers());

describe("adaptive document history polling", () => {
  const item = (
    status: string,
    uploadStatus = "completed",
    updatedAt = "2026-12-30T00:00:00Z",
  ) => ({
    items: [{ status, uploadStatus, updatedAt }],
  });
  const now = Date.parse("2026-12-30T00:00:25Z");
  it("stops terminal, password and manual waiting history timers; retains active and error fallback", () => {
    expect(
      historyRefetchInterval(
        [item("completed"), item("needs_password"), item("waiting_processing")],
        false,
      ),
    ).toBe(false);
    expect(historyRefetchInterval([item("queued")], false)).toBe(5000);
    expect(historyRefetchInterval([item("running")], false, 4000)).toBe(4000);
    expect(historyRefetchInterval([item("waiting_upload", "uploading")], false, 5000, now)).toBe(
      5000,
    );
    expect(
      historyRefetchInterval([item("waiting_upload", "initiated")], false, 5000, now + 120_000),
    ).toBe(false);
    expect(historyRefetchInterval(undefined, true)).toBe(15_000);
  });
});

function fixture(active = false) {
  vi.useFakeTimers();
  vi.setSystemTime(10_000);
  const state = { active, loaded: true, connected: true };
  let visible = true;
  let online = true;
  const refresh = vi.fn().mockResolvedValue(true);
  const scheduler = createUploaderSyncScheduler({
    refresh,
    activity: () => state,
    visible: () => visible,
    online: () => online,
  });
  return {
    state,
    refresh,
    scheduler,
    setVisible: (value: boolean) => {
      visible = value;
    },
    setOnline: (value: boolean) => {
      online = value;
    },
  };
}

describe("bounded uploader sync", () => {
  it("does not perpetually defer SSE bursts and discovers idle imports by full scan", async () => {
    const f = fixture();
    await vi.advanceTimersByTimeAsync(100);
    for (let i = 0; i < 60; i++) {
      f.scheduler.signalChange();
      await vi.advanceTimersByTimeAsync(10);
    }
    expect(f.refresh.mock.calls).toEqual([["full"]]);
    await vi.advanceTimersByTimeAsync(700);
    expect(f.refresh.mock.calls).toEqual([["full"], ["full"]]);
    f.scheduler.dispose();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(f.refresh).toHaveBeenCalledTimes(2);
  });
  it("refreshes active jobs by ID and backs off healthy SSE/hidden fallback", async () => {
    const f = fixture(true);
    await vi.advanceTimersByTimeAsync(10);
    f.scheduler.streamStatus(true);
    await vi.advanceTimersByTimeAsync(2500);
    expect(f.refresh).toHaveBeenCalledTimes(1);
    f.scheduler.signalChange();
    await vi.advanceTimersByTimeAsync(1250);
    expect(f.refresh.mock.calls.at(-1)).toEqual(["active"]);
    f.setVisible(false);
    await vi.advanceTimersByTimeAsync(12_000);
    expect(f.refresh).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(4000);
    expect(f.refresh.mock.calls.at(-1)).toEqual(["active"]);
    f.scheduler.dispose();
  });
  it("does not query idle hidden or offline, then recovers on focus/online", async () => {
    const f = fixture();
    await vi.advanceTimersByTimeAsync(100);
    f.setVisible(false);
    f.setOnline(false);
    f.scheduler.signalChange();
    await vi.advanceTimersByTimeAsync(180_000);
    expect(f.refresh).toHaveBeenCalledTimes(1);
    f.setVisible(true);
    f.setOnline(true);
    f.scheduler.signalRecovery();
    f.scheduler.signalRecovery();
    await vi.advanceTimersByTimeAsync(1250);
    expect(f.refresh.mock.calls).toEqual([["full"], ["full"]]);
    f.scheduler.dispose();
  });
  it("preserves one trailing terminal signal and rejects work after disposal", async () => {
    const f = fixture(true);
    await vi.advanceTimersByTimeAsync(10);
    let resolve!: (value: boolean) => void;
    f.refresh.mockImplementationOnce(
      () =>
        new Promise<boolean>((r) => {
          resolve = r;
        }),
    );
    f.scheduler.signalChange();
    await vi.advanceTimersByTimeAsync(1250);
    for (let i = 0; i < 30; i++) f.scheduler.signalChange();
    resolve(true);
    await vi.advanceTimersByTimeAsync(1250);
    expect(f.refresh).toHaveBeenCalledTimes(3);
    f.scheduler.signalChange();
    f.scheduler.dispose();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(f.refresh).toHaveBeenCalledTimes(3);
  });
  it("backs off transient refresh failures and recovers without event flooding", async () => {
    const f = fixture(true);
    await vi.advanceTimersByTimeAsync(10);
    f.refresh.mockResolvedValueOnce(false);
    f.scheduler.signalChange();
    await vi.advanceTimersByTimeAsync(1250);
    expect(f.refresh).toHaveBeenCalledTimes(2);
    for (let i = 0; i < 30; i++) f.scheduler.signalChange();
    await vi.advanceTimersByTimeAsync(1250);
    expect(f.refresh).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1250);
    expect(f.refresh).toHaveBeenCalledTimes(3);
    f.scheduler.dispose();
  });
});
