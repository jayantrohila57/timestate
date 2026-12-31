import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type ImportBatch,
  ImportHistoryDetail,
  type ImportHistoryLabels,
  ImportHistoryList,
} from "@timestate/module-upload/components";

afterEach(cleanup);
const labels: ImportHistoryLabels = {
  emptyTitle: "No imports",
  emptyDescription: "Upload first",
  loading: "Loading history",
  error: "History failed",
  retry: "Retry",
  previous: "Previous",
  next: "Next",
  back: "Back",
  itemCount: (x) => `${x} files`,
  finished: (x, y) => `${x}/${y} finished`,
  status: (x) => x,
  stage: (x) => x,
  date: (x) => x,
  bytes: (x, y) => `${x}/${y} bytes`,
  reason: (x) => x,
  openLibraryFile: "Open file",
  viewWorkflow: "View workflow",
  resumeProcessing: "Resume processing",
  duplicateReused: "Existing file reused",
  aiActivityLocale: "en-IN",
};
const now = "2026-12-30T00:00:00Z";
const item: ImportBatch["items"][number] = {
  id: "qa-one",
  uploadId: "qa-upload",
  fileId: "qa-file",
  fileName: "sample.pdf",
  mimeType: "application/pdf",
  journal: [],
  status: "completed",
  stage: "indexing",
  attempts: 1,
  reasonCode: null,
  chunkCount: 1,
  uploadStatus: "completed",
  totalBytes: 10,
  receivedBytes: 10,
  createdAt: now,
  updatedAt: now,
  aiUsage: [
    {
      provider: "gateway",
      model: "qa-model",
      operation: "document.classification",
      module: "metadata",
      calls: 1,
      inputTokens: 10,
      outputTokens: 2,
      embeddingTokens: null,
    },
  ],
};
const batch: ImportBatch = {
  id: "qa-batch",
  status: "completed",
  processingStarted: true,
  processingStartedAt: now,
  total: 2,
  finished: 2,
  items: [item, { ...item, id: "qa-two", fileId: null, fileName: "receipt.pdf", aiUsage: [] }],
  createdAt: now,
};
const detail = {
  loading: false,
  error: false,
  labels,
  onRetry: vi.fn(),
  onBack: vi.fn(),
  onFile: vi.fn(),
};
describe("Import History compact rows", () => {
  it("keeps recorded AI detail behind info and does not introduce new mutations", () => {
    render(<ImportHistoryDetail {...detail} batch={batch} />);
    const row = screen.getByRole("region", { name: "AI activity" });
    expect(row.textContent).toContain("12 recorded tokens");
    expect(row.textContent).not.toContain("qa-model");
    fireEvent.click(within(row).getByRole("button"));
    expect(screen.getByText("qa-model", { exact: false })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Resume processing" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open file" }));
    expect(detail.onFile).toHaveBeenCalledWith("qa-file");
  });
  it("shows genuine file formats and distinct accessible workflow status icons", () => {
    const mixed: ImportBatch = {
      ...batch,
      status: "needs_password",
      finished: 1,
      items: [
        item,
        {
          ...item,
          id: "qa-two",
          fileName: "statement.xlsx",
          mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          status: "needs_password",
          fileId: null,
          aiUsage: [],
        },
      ],
    };
    const v = render(<ImportHistoryDetail {...detail} batch={mixed} />);
    expect(v.container.querySelector('[data-slot="file-type"][data-type="pdf"]')).toBeTruthy();
    expect(v.container.querySelector('[data-slot="file-type"][data-type="xlsx"]')).toBeTruthy();
    const blocked = v.container.querySelector('[data-import-status="needs_password"]');
    expect(blocked?.className).toContain("text-amber-900");
    expect(blocked?.querySelector("svg")).toBeTruthy();
    const success = v.container.querySelector('[data-import-status="completed"]');
    expect(success?.className).toContain("text-emerald-800");
    expect(success?.querySelector("svg")).toBeTruthy();
    expect(screen.getByText("1/2 finished", { exact: false })).toBeTruthy();
    v.rerender(
      <ImportHistoryList
        batches={[mixed]}
        total={1}
        offset={0}
        limit={25}
        loading={false}
        error={false}
        labels={labels}
        onRetry={vi.fn()}
        onPage={vi.fn()}
        onOpen={vi.fn()}
      />,
    );
    expect(v.container.querySelector('[data-slot="file-type"][data-type="pdf"]')).toBeTruthy();
    expect(screen.getByRole("button", { name: /sample.pdf.*needs_password/ })).toBeTruthy();
  });
  it("stacks actual duplicate and mixed file types, plus the truthful overflow count", () => {
    const many = {
      ...batch,
      total: 7,
      items: [
        item,
        { ...item, id: "duplicate", fileName: "other.pdf" },
        { ...item, id: "excel", fileName: "sample.xlsx" },
        { ...item, id: "overflow", fileName: "receipt.png" },
      ],
    };
    const props = {
      total: 1,
      offset: 0,
      limit: 25,
      loading: false,
      error: false,
      labels,
      onRetry: vi.fn(),
      onPage: vi.fn(),
      onOpen: vi.fn(),
    };
    const v = render(<ImportHistoryList {...props} batches={[many]} />);
    const stack = screen.getByRole("img", { name: "7 files" });
    expect(stack.querySelectorAll('[data-type="pdf"]')).toHaveLength(2);
    expect(stack.querySelectorAll('[data-type="xlsx"]')).toHaveLength(1);
    expect(stack.textContent).toContain("+4");
    expect(stack.querySelector("[data-slot=avatar-group]")).toBeNull();
    expect(stack.querySelector("[data-slot=avatar-group-count]")).toBeNull();
    expect(stack.querySelectorAll(":scope > [data-slot=file-type]")).toHaveLength(3);
    expect(stack.querySelector(":scope > [data-slot=file-stack-more]")?.className).not.toMatch(
      /(?:border|bg-|rounded)/,
    );
    expect(stack.className).not.toMatch(/(?:border|bg-|rounded)/);
    expect(screen.getByRole("button", { name: /sample.pdf/ }).textContent).not.toContain("+6");
    v.rerender(<ImportHistoryList {...props} batches={[{ ...many, items: [] }]} />);
    const emptyStack = screen.getByRole("img", { name: "7 files" });
    expect(emptyStack.querySelectorAll('[data-slot="file-type"]')).toHaveLength(0);
    expect(emptyStack.textContent).toContain("+7");
  });
  it("preserves loading, empty and retryable error states", () => {
    const v = render(<ImportHistoryDetail {...detail} loading batch={undefined} />);
    expect(screen.getByLabelText("Loading history")).toBeTruthy();
    v.rerender(<ImportHistoryDetail {...detail} batch={undefined} />);
    expect(screen.getByText("No imports")).toBeTruthy();
    v.rerender(<ImportHistoryDetail {...detail} batch={undefined} error />);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(detail.onRetry).toHaveBeenCalledTimes(1);
  });
  it("continues real offset pagination and existing open action", () => {
    const onPage = vi.fn(),
      onOpen = vi.fn();
    render(
      <ImportHistoryList
        batches={[batch]}
        total={26}
        offset={0}
        limit={25}
        loading={false}
        error={false}
        labels={labels}
        onRetry={vi.fn()}
        onPage={onPage}
        onOpen={onOpen}
      />,
    );
    expect(screen.getByRole("button", { name: "Previous" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPage).toHaveBeenCalledWith(25);
    fireEvent.click(screen.getByRole("button", { name: /sample.pdf/ }));
    expect(onOpen).toHaveBeenCalledWith("qa-batch", expect.any(HTMLButtonElement));
  });
});
