import type { UploaderAdapter, UploaderBatch } from "@timestate/feature-uploader-kit/types";

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UploaderProvider, useUploaderKit } from "@timestate/feature-uploader-kit/provider";
import { UploaderQueueBody, UploaderQueueFooter } from "@timestate/feature-uploader-kit/queue";
import {
  UploaderQueueProvider,
  useUploaderQueue,
} from "@timestate/feature-uploader-kit/queue-provider";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

function Probe({ batchId }: { batchId: string }) {
  const queue = useUploaderQueue();
  const visibility = useUploaderKit();
  return (
    <>
      <button type="button" onClick={visibility.open}>
        Open uploader
      </button>
      <button type="button" onClick={() => void queue.showBatch(batchId)}>
        Recover import
      </button>
      <button type="button" onClick={() => void queue.refreshNow()}>
        Refresh imports
      </button>
      <output data-testid="visibility">{visibility.visibility}</output>
      <output data-testid="history">{queue.batches.map((batch) => batch.id).join(",")}</output>
      <section aria-label="Upload conversation">
        <UploaderQueueBody />
      </section>
      <footer>
        <UploaderQueueFooter />
      </footer>
    </>
  );
}

describe("upload summary Done footer", () => {
  it.each(["completed", "needs_password"] as const)(
    "starts a fresh upload without changing a %s import",
    async (status) => {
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
        id: "import-one",
        status,
        total: 1,
        finished: status === "completed" ? 1 : 0,
        processingStarted: true,
        createdAt: timestamp,
        items: [
          {
            id: "item-one",
            uploadId: "upload-one",
            fileId: "file-one",
            fileName: "previous.pdf",
            status,
            stage: "indexing",
            attempts: 1,
            reasonCode: null,
            chunkCount: status === "completed" ? 1 : null,
            ...(status === "completed"
              ? {
                  category: "bank_statement",
                  folderName: "Bank Accounts",
                  classificationReason: "CLASSIFIED",
                  organizationReason: "FOLDER_ASSIGNED",
                }
              : {}),
            uploadStatus: "completed",
            totalBytes: 10,
            receivedBytes: 10,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      };
      const mutation = vi.fn(async () => {
        throw new Error("Done must not mutate server data");
      });
      const listBatches = vi.fn(async () => [batch]);
      const adapter: UploaderAdapter = {
        listBatches,
        getBatch: async () => batch,
        createBatch: mutation,
        transfer: mutation,
        startProcessing: mutation,
        retryItem: mutation,
        cancelItem: mutation,
        cancelBatch: mutation,
        submitPassword: mutation,
      };
      const renderUploader = (recoveryScope = "owner-one") =>
        render(
          <UploaderProvider>
            <UploaderQueueProvider adapter={adapter} recoveryScope={recoveryScope}>
              <Probe batchId={batch.id} />
            </UploaderQueueProvider>
          </UploaderProvider>,
        );
      const first = renderUploader();
      await waitFor(() => expect(screen.getByTestId("history").textContent).toBe(batch.id));
      fireEvent.click(screen.getByRole("button", { name: "Open uploader" }));
      fireEvent.click(screen.getByRole("button", { name: "Recover import" }));
      fireEvent.click(await screen.findByRole("button", { name: "View summary" }));
      const footer = screen.getByRole("contentinfo");
      const summary = screen.getByRole("region", { name: "Import summary" });
      expect(summary).toBeTruthy();
      if (status === "completed") {
        expect(within(summary).getByText("Organized")).toBeTruthy();
        expect(
          within(summary).getByText(/Bank Accounts · Classified · Assigned to folder/u),
        ).toBeTruthy();
      }
      expect(screen.getAllByRole("button", { name: /^Done$/u })).toHaveLength(1);
      fireEvent.click(within(footer).getByRole("button", { name: "Done" }));
      expect(screen.getByTestId("visibility").textContent).toBe("open");
      expect(screen.queryByRole("region", { name: "Import summary" })).toBeNull();
      expect(screen.queryByText("previous.pdf")).toBeNull();
      expect(screen.getByLabelText("Choose files")).toBeTruthy();
      expect(
        (within(footer).getByRole("button", { name: "Start upload" }) as HTMLButtonElement)
          .disabled,
      ).toBe(true);
      fireEvent.click(screen.getByRole("button", { name: "Refresh imports" }));
      await waitFor(() => expect(listBatches.mock.calls.length).toBeGreaterThan(1));
      expect(screen.getByTestId("history").textContent).toBe(batch.id);
      const picker = screen.getByLabelText("Choose files");
      fireEvent.change(picker, {
        target: { files: [new File(["new"], "fresh.txt", { type: "text/plain" })] },
      });
      expect(screen.getByText("fresh.txt")).toBeTruthy();
      expect(
        (within(footer).getByRole("button", { name: "Start upload" }) as HTMLButtonElement)
          .disabled,
      ).toBe(false);
      // Unmount the entire provider tree to simulate an actual fresh page load.
      first.unmount();
      const reloaded = renderUploader();
      await waitFor(() => expect(screen.getByTestId("history").textContent).toBe(batch.id));
      expect(screen.getByTestId("visibility").textContent).toBe("closed");
      expect(screen.queryByRole("region", { name: "Import summary" })).toBeNull();
      expect(screen.queryByText("previous.pdf")).toBeNull();
      expect(screen.getByLabelText("Choose files")).toBeTruthy();

      if (status === "needs_password") {
        reloaded.unmount();
        // The acknowledgement is neither account-global nor a server-side dismissal.
        const otherAccount = renderUploader("owner-two");
        await waitFor(() => expect(screen.getByTestId("visibility").textContent).toBe("minimized"));
        expect(screen.getByTestId("history").textContent).toBe(batch.id);
        otherAccount.unmount();

        // A dismissed, newer password-deferred summary must not hide a different, genuine
        // unfinished import. Nor can it delete or cancel either import.
        const active: UploaderBatch = {
          ...batch,
          id: "unfinished",
          status: "waiting_processing",
          processingStarted: false,
          createdAt: "2026-12-28T06:00:00Z",
          items: batch.items.map((item) => ({
            ...item,
            id: "unfinished-item",
            uploadId: "unfinished-upload",
            fileName: "unfinished.pdf",
            status: "waiting_processing",
            stage: "metadata",
          })),
        };
        listBatches.mockResolvedValue([batch, active]);
        const withUnfinished = renderUploader();
        await waitFor(() => expect(screen.getByTestId("visibility").textContent).toBe("minimized"));
        expect(screen.getByTestId("history").textContent).toBe(`${batch.id},${active.id}`);
        expect(screen.getByRole("button", { name: "Start processing" })).toBeTruthy();
        expect(screen.queryByText("previous.pdf")).toBeNull();
        withUnfinished.unmount();
        listBatches.mockResolvedValue([batch]);
        renderUploader();
        await waitFor(() => expect(screen.getByTestId("history").textContent).toBe(batch.id));
      }

      // Explicitly reopening an acknowledged import from History still works.
      fireEvent.click(screen.getByRole("button", { name: "Open uploader" }));
      fireEvent.click(screen.getByRole("button", { name: "Recover import" }));
      fireEvent.click(await screen.findByRole("button", { name: "View summary" }));
      expect(screen.getByRole("region", { name: "Import summary" })).toBeTruthy();
      expect(mutation).not.toHaveBeenCalled();
    },
  );
});
