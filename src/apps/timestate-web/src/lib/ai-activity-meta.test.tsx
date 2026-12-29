import type { UploaderAdapter, UploaderBatch } from "@timestate/feature-uploader-kit/types";
import type { AiActivityMetaRow } from "@timestate/packages-ui/components/ai-activity-meta";

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UploaderProvider } from "@timestate/feature-uploader-kit/provider";
import { UploaderQueueBody, UploaderQueueFooter } from "@timestate/feature-uploader-kit/queue";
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
    const rows = within(meta).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    const [first, second] = rows;
    if (!(first && second)) throw new Error("Expected both module rows");
    expect(within(first).getByText("Module: Library", { exact: false })).toBeTruthy();
    expect(within(second).getByText("Module: Search", { exact: false })).toBeTruthy();
    expect(within(first).getByText("0", { selector: "dd" })).toBeTruthy();
    expect(within(first).getByText("Unreported", { selector: "dd" })).toBeTruthy();
    expect(within(first).getByText("1,00,000", { selector: "dd" })).toBeTruthy();
    expect(within(second).getByText("4", { selector: "dd" })).toBeTruthy();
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
