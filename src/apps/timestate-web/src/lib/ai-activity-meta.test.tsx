import type { UploaderAdapter, UploaderBatch } from "@timestate/feature-uploader-kit/types";
import type { AiActivityMetaRow } from "@timestate/packages-ui/components/ai-activity-meta";

import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UploaderProvider } from "@timestate/feature-uploader-kit/provider";
import {
  completedFirstUploadItems,
  UploaderQueueBody,
  UploaderQueueFooter,
} from "@timestate/feature-uploader-kit/queue";
import {
  UploaderQueueProvider,
  useUploaderQueue,
} from "@timestate/feature-uploader-kit/queue-provider";
import { AiActivityMeta } from "@timestate/packages-ui/components/ai-activity-meta";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const usage: AiActivityMetaRow = {
  provider: "ollama",
  model: "qwen3:0.6b",
  operation: "document.classification",
  module: "library",
  calls: 1,
  inputTokens: 0,
  outputTokens: null,
  embeddingTokens: 100000,
};

describe("recorded AI activity metadata", () => {
  it("shows separate modules, real zero values, missing measurements and local number formatting", () => {
    render(
      <AiActivityMeta
        rows={[usage, { ...usage, module: "search", embeddingTokens: 4 }]}
        locale="en-IN"
        labels={{ title: "Recorded AI", notReported: "Unreported" }}
        moduleLabel={(key) => key.slice(0, 1).toUpperCase() + key.slice(1)}
      />,
    );
    const meta = screen.getByRole("region", { name: "Recorded AI" });
    const disclosure = within(meta).getByRole("button");
    expect(disclosure.getAttribute("aria-expanded")).toBe("false");
    expect(meta.textContent).toContain("1,00,004 recorded tokens");
    expect(meta.textContent).not.toContain("qwen3:0.6b");
    expect(within(meta).queryAllByRole("listitem")).toHaveLength(0);
    fireEvent.click(disclosure);
    expect(disclosure.getAttribute("aria-expanded")).toBe("true");
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    const [first, second] = rows;
    if (!(first && second)) throw new Error("Expected both module rows");
    expect(within(first).getByText("Module: Library", { exact: false })).toBeTruthy();
    expect(within(second).getByText("Module: Search", { exact: false })).toBeTruthy();
    expect(within(first).getByText("0", { selector: "dd" })).toBeTruthy();
    expect(within(first).getByText("Unreported", { selector: "dd" })).toBeTruthy();
    expect(within(first).getByText("1,00,000", { selector: "dd" })).toBeTruthy();
    expect(within(second).getByText("4", { selector: "dd" })).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("reveals details on focus without expanding the row", async () => {
    render(<AiActivityMeta rows={[usage]} />);
    const region = screen.getByRole("region", { name: "AI activity" });
    const trigger = within(region).getByRole("button", { name: "AI activity" });
    act(() => trigger.focus());
    await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
    expect(within(region).queryByText("qwen3:0.6b", { exact: false })).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
  it("renders nothing without recorded activity", () => {
    const view = render(<AiActivityMeta rows={[]} />);
    expect(view.container.firstChild).toBeNull();
  });
});

function Probe() {
  const queue = useUploaderQueue();
  return (
    <>
      <button type="button" onClick={() => void queue.showBatch("ai-import")}>
        Recover import
      </button>
      <button type="button" onClick={() => void queue.refreshNow()}>
        Refresh import
      </button>
      <output data-testid="history">{queue.batches.length}</output>
      <UploaderQueueBody />
      <UploaderQueueFooter />
    </>
  );
}

describe("uploader activity context", () => {
  it("shows only recorded AI activity on processing and summary, never upload-only cards", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    const timestamp = "2026-12-29T06:00:00Z";
    const batch: UploaderBatch = {
      id: "ai-import",
      status: "completed",
      total: 2,
      finished: 2,
      processingStarted: true,
      createdAt: timestamp,
      items: [
        {
          id: "with-usage",
          uploadId: "upload-one",
          fileId: "file-one",
          fileName: "statement.pdf",
          status: "completed",
          stage: "indexing",
          attempts: 1,
          reasonCode: null,
          chunkCount: 1,
          uploadStatus: "completed",
          totalBytes: 10,
          receivedBytes: 10,
          createdAt: timestamp,
          updatedAt: timestamp,
          aiUsage: [usage],
        },
        {
          id: "without-usage",
          uploadId: "upload-two",
          fileId: "file-two",
          fileName: "receipt.pdf",
          status: "completed",
          stage: "indexing",
          attempts: 1,
          reasonCode: null,
          chunkCount: 1,
          uploadStatus: "completed",
          totalBytes: 10,
          receivedBytes: 10,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
      ],
    };
    const mutation = vi.fn(async () => {
      throw new Error("Activity display must not mutate import data");
    });
    const adapter: UploaderAdapter = {
      listBatches: async () => [batch],
      getBatch: async () => batch,
      createBatch: mutation,
      transfer: mutation,
      startProcessing: mutation,
      retryItem: mutation,
      cancelItem: mutation,
      cancelBatch: mutation,
      submitPassword: mutation,
    };
    render(
      <UploaderProvider>
        <UploaderQueueProvider adapter={adapter}>
          <Probe />
        </UploaderQueueProvider>
      </UploaderProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("history").textContent).toBe("1"));
    fireEvent.click(screen.getByRole("button", { name: "Recover import" }));
    const uploadCard = document.querySelector<HTMLElement>(
      '[data-uploader-motion-key="upload:with-usage"]',
    );
    const processingCard = document.querySelector<HTMLElement>(
      '[data-uploader-motion-key="processing:with-usage"]',
    );
    const noUsageCard = document.querySelector<HTMLElement>(
      '[data-uploader-motion-key="processing:without-usage"]',
    );
    expect(uploadCard).toBeTruthy();
    expect(processingCard).toBeTruthy();
    expect(noUsageCard).toBeTruthy();
    if (!(uploadCard && processingCard && noUsageCard)) throw new Error("Expected all file cards");
    expect(within(uploadCard).queryByRole("region", { name: "AI activity" })).toBeNull();
    expect(within(noUsageCard).queryByRole("region", { name: "AI activity" })).toBeNull();
    expect(within(processingCard).getByRole("region", { name: "AI activity" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "View summary" }));
    const summary = screen.getByRole("region", { name: "Import summary" });
    expect(within(summary).getByRole("region", { name: "AI activity" })).toBeTruthy();
    expect(within(summary).getByText("statement.pdf")).toBeTruthy();
    expect(within(summary).queryByText("receipt.pdf")).toBeNull();
    expect(mutation).not.toHaveBeenCalled();
  });
});

describe("uploader automatic disclosure", () => {
  it("stably partitions upload rows without changing their identity or input order", () => {
    const items = [
      { id: "a", uploadStatus: "uploading" },
      { id: "b", uploadStatus: "completed" },
      { id: "c", uploadStatus: "failed" },
      { id: "d", uploadStatus: "completed" },
      { id: "e", uploadStatus: "uploading" },
    ] as const;
    const sorted = completedFirstUploadItems(items);
    expect(sorted.map((item) => item.id)).toEqual(["b", "d", "c", "a", "e"]);
    expect(sorted[0]).toBe(items[1]);
    expect(items.map((item) => item.id)).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("collapses successful transfers and stages, but leaves password and retry cases open", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    const timestamp = "2026-12-29T06:00:00Z";
    const initial = {
      id: "one",
      uploadId: "upload-one",
      fileId: null,
      fileName: "sample.pdf",
      status: "waiting_upload",
      stage: "upload",
      attempts: 0,
      reasonCode: null,
      chunkCount: null,
      uploadStatus: "uploading",
      totalBytes: 10,
      receivedBytes: 2,
      createdAt: timestamp,
      updatedAt: timestamp,
    } as const;
    let batch: UploaderBatch = {
      id: "ai-import",
      status: "pending",
      total: 1,
      finished: 0,
      createdAt: timestamp,
      items: [initial],
    };
    const invalid = vi.fn(async () => {
      throw new Error("Unexpected mutation");
    });
    const adapter: UploaderAdapter = {
      listBatches: async () => [batch],
      getBatch: async () => batch,
      createBatch: invalid,
      transfer: invalid,
      retryItem: invalid,
      cancelItem: invalid,
      cancelBatch: invalid,
      submitPassword: invalid,
      startProcessing: invalid,
    };
    const { container } = render(
      <UploaderProvider>
        <UploaderQueueProvider adapter={adapter}>
          <Probe />
        </UploaderQueueProvider>
      </UploaderProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("history").textContent).toBe("1"));
    fireEvent.click(screen.getByRole("button", { name: "Recover import" }));
    const trigger = (phase: string, id: string) => {
      const button = document.querySelector<HTMLElement>(
        `[data-uploader-motion-key="${phase}:${id}"] [data-slot="trace-collapsible-trigger"]`,
      );
      if (!button) throw new Error("Missing file disclosure");
      return button;
    };
    await waitFor(() =>
      expect(trigger("upload", "one").getAttribute("aria-expanded")).toBe("true"),
    );
    const stored = {
      ...initial,
      uploadStatus: "completed",
      fileId: "file-one",
      receivedBytes: 10,
      status: "waiting_processing",
      stage: "verifying",
      updatedAt: "2026-12-29T06:01:00Z",
    } as const;
    batch = { ...batch, items: [stored], status: "waiting_processing" };
    fireEvent.click(screen.getByRole("button", { name: "Refresh import" }));
    await waitFor(() =>
      expect(trigger("upload", "one").getAttribute("aria-expanded")).toBe("false"),
    );
    fireEvent.click(trigger("upload", "one"));
    expect(trigger("upload", "one").getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Refresh import" }));
    await waitFor(() =>
      expect(trigger("upload", "one").getAttribute("aria-expanded")).toBe("true"),
    );
    const stageTriggers = document.querySelectorAll(
      '[data-uploader-motion-key="upload:one"] [data-uploader-stage-segment] [data-slot="trace-collapsible-trigger"]',
    );
    expect(stageTriggers).toHaveLength(2);
    expect(
      [...stageTriggers].every((button) => button.getAttribute("aria-expanded") === "false"),
    ).toBe(true);
    batch = {
      ...batch,
      processingStarted: true,
      status: "running",
      total: 3,
      items: [
        {
          ...stored,
          status: "completed",
          stage: "indexing",
          chunkCount: 1,
          classificationReason: "CLASSIFIED",
          updatedAt: "2026-12-29T06:02:00Z",
        },
        {
          ...stored,
          id: "two",
          uploadId: "upload-two",
          status: "queued",
          stage: "indexing",
          reasonCode: "AI_RATE_LIMITED_CLASSIFICATION",
          updatedAt: "2026-12-29T06:02:00Z",
        },
        {
          ...stored,
          id: "three",
          uploadId: "upload-three",
          status: "needs_password",
          stage: "extracting",
          reasonCode: "PASSWORD_REQUIRED",
          updatedAt: "2026-12-29T06:02:00Z",
        },
      ],
    };
    fireEvent.click(screen.getByRole("button", { name: "Refresh import" }));
    await waitFor(() =>
      expect(trigger("processing", "one").getAttribute("aria-expanded")).toBe("false"),
    );
    expect(trigger("processing", "two").getAttribute("aria-expanded")).toBe("true");
    expect(trigger("processing", "two").textContent).toContain("Waiting to retry");
    expect(trigger("processing", "three").getAttribute("aria-expanded")).toBe("true");
    const cancelBatch = screen.getByRole("button", { name: "Cancel batch" });
    expect(cancelBatch.className).toContain("border-input");
    expect(cancelBatch.className).not.toContain("border-transparent");

    expect(
      [...document.querySelectorAll("[data-uploader-status-group]")].map((element) =>
        element.getAttribute("data-uploader-status-group"),
      ),
    ).toEqual(["completed", "attention", "processing"]);
    Object.defineProperty(container, "scrollHeight", { configurable: true, value: 800 });
    Object.defineProperty(container, "clientHeight", { configurable: true, value: 300 });
    container.scrollTop = 100;
    fireEvent.wheel(container, { deltaY: -20 });
    const resume = screen.getByRole("button", { name: "Resume following" });
    expect(resume).toBeTruthy();
    expect(container.scrollTop).toBe(100);
    fireEvent.click(resume);
    expect(container.scrollTop).toBe(800);
    expect(screen.queryByRole("button", { name: "Resume following" })).toBeNull();
    expect(invalid).not.toHaveBeenCalled();
  });
});
