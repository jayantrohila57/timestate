import { File as NodeFile } from "node:buffer";
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildIntlConfigForPreferences,
  buildUseIntlProviderProps,
  defaultDisplayPreferences,
} from "@timestate/feature-intl";
import { UploaderProvider, useUploaderKit } from "@timestate/feature-uploader-kit/provider";
import { UploaderQueueBody, UploaderQueueFooter } from "@timestate/feature-uploader-kit/queue";
import {
  UploaderQueueProvider,
  useUploaderQueue,
} from "@timestate/feature-uploader-kit/queue-provider";
import { createImportWorkflowAdapter } from "@timestate/module-upload/client";

import { useUploadQueueLabels } from "./upload-queue-labels";

// Opt-in local integration only: explicitly supplied disposable account cookie and synthetic encrypted PDF.
// Never run against the user's account or persist any document password in source/state/query cache.
const enabled = process.env["TIMESTATE_LIVE_IMPORT_QA"] === "1";
const origin = "http://localhost:4000";
const cookiePath = process.env["TIMESTATE_TEST_COOKIE_FILE"];
const actorPath = process.env["TIMESTATE_TEST_ACTOR_FILE"];
const pdfPath = process.env["TIMESTATE_TEST_ENCRYPTED_PDF"];
const syntheticPassword = process.env["TIMESTATE_TEST_PDF_PASSWORD"];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function Probe() {
  const queue = useUploaderQueue();
  const labels = useUploadQueueLabels();
  const visibility = useUploaderKit();
  const items = queue.batches.flatMap((batch) => batch.items);
  return (
    <>
      <button type="button" onClick={visibility.open}>
        Show upload
      </button>
      <button type="button" onClick={visibility.minimize}>
        Hide upload
      </button>
      <output data-testid="visibility">{visibility.visibility}</output>
      <output data-testid="state">
        {items.map((item) => `${item.fileName}:${item.status}:${item.reasonCode ?? ""}`).join("|")}
      </output>
      <output data-testid="view-action" />
      <UploaderQueueBody labels={labels} />
      <UploaderQueueFooter
        labels={labels}
        onViewFiles={(id) => {
          const output = document.querySelector('[data-testid="view-action"]');
          if (output) output.textContent = `files:${id}`;
        }}
        onViewImportHistory={(id) => {
          const output = document.querySelector('[data-testid="view-action"]');
          if (output) output.textContent = `history:${id}`;
        }}
      />
    </>
  );
}
describe.skipIf(!enabled)("live Time State uploader DOM → oRPC → queue → pgvector", () => {
  it("uses the actual picker, batch transfer, transient wrong/correct PDF passwords and durable rehydration", async () => {
    if (!(cookiePath && actorPath && pdfPath && syntheticPassword))
      throw new Error("Disposable QA fixtures required");
    const actor = readFileSync(actorPath, "utf8").trim();
    const cookie = readFileSync(cookiePath, "utf8")
      .split(/\r?\n/u)
      .filter(
        (line) => line.startsWith("#HttpOnly_") || (!line.startsWith("#") && line.includes("\t")),
      )
      .map((line) => line.split("\t"))
      .map((fields) => `${fields[5]}=${fields[6]}`)
      .join("; ");
    expect(cookie.length).toBeGreaterThan(0);
    const nativeFetch = globalThis.fetch;
    vi.stubGlobal("crypto", webcrypto);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      );
      if (url.origin !== origin) throw new Error("Refusing non-local integration request");
      const headers = new Headers(init?.headers);
      headers.set("Cookie", cookie);
      headers.set("Origin", origin);
      return nativeFetch(input, { ...init, headers });
    });
    const adapter = createImportWorkflowAdapter({
      actorId: actor,
      preferences: defaultDisplayPreferences("en-IN"),
      config: { apiOrigin: origin },
    });
    const intl = buildUseIntlProviderProps(buildIntlConfigForPreferences({ locale: "en-IN" }));
    const fixture = () => (
      <IntlProvider
        locale={intl.locale}
        messages={intl.messages}
        timeZone={intl.timeZone}
        formats={intl.formats}
      >
        <UploaderProvider>
          <UploaderQueueProvider
            adapter={adapter}
            limits={{ maxFiles: 20, maxBytesPerFile: 10 * 1024 * 1024, accept: ".txt,.pdf" }}
          >
            <Probe />
          </UploaderQueueProvider>
        </UploaderProvider>
      </IntlProvider>
    );
    const view = render(fixture());
    fireEvent.click(screen.getByRole("button", { name: "Show upload" }));
    const input = screen.getByLabelText("Choose files");
    const txt = new NodeFile(
      ["Synthetic DOM integration invoice. No real financial data."],
      "dom-integration.txt",
      { type: "text/plain" },
    );
    const pdf = new NodeFile([readFileSync(pdfPath)], "dom-encrypted.pdf", {
      type: "application/pdf",
    });
    const invalid = new NodeFile(["synthetic"], "unsupported.exe", {
      type: "application/octet-stream",
    });
    fireEvent.change(input, { target: { files: [txt, pdf, invalid] } });
    expect(screen.getByText(/File type is not supported/u)).toBeTruthy();
    expect(screen.getByText("dom-integration.txt")).toBeTruthy();
    expect(screen.getByText("dom-encrypted.pdf")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Hide upload" }));
    expect(screen.getByTestId("visibility").textContent).toBe("minimized");
    fireEvent.click(screen.getByRole("button", { name: "Show upload" }));
    expect(screen.getByText("dom-encrypted.pdf")).toBeTruthy();
    await waitFor(
      () =>
        expect(
          (screen.getByRole("button", { name: "Start upload" }) as HTMLButtonElement).disabled,
        ).toBe(false),
      { timeout: 20000 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Start upload" }));
    await waitFor(
      () => {
        expect(screen.getByTestId("state").textContent).toContain(
          "dom-integration.txt:waiting_processing",
        );
        expect(screen.getByTestId("state").textContent).toContain(
          "dom-encrypted.pdf:waiting_processing",
        );
      },
      { timeout: 90000 },
    );
    const held = await adapter.listBatches(new AbortController().signal);
    expect(held[0]?.processingStarted).toBe(false);
    expect(
      held[0]?.items.every((item) => item.attempts === 0 && item.uploadStatus === "completed"),
    ).toBe(true);
    expect(screen.queryByRole("region", { name: "Import summary" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Start processing" }));
    await waitFor(
      () => {
        const status = screen.getByTestId("state").textContent;
        expect(status).toContain("dom-integration.txt:completed");
        expect(status).toContain("dom-encrypted.pdf:needs_password");
      },
      { timeout: 90000 },
    );
    expect(screen.queryByRole("region", { name: "Import summary" })).toBeNull();
    expect(screen.queryByLabelText("PDF password")).toBeNull();
    expect(document.body.textContent).not.toContain("Web.uploadQueue.");
    fireEvent.click(screen.getByRole("button", { name: "Resume processing" }));
    const password = screen.getByLabelText("PDF password") as HTMLInputElement;
    fireEvent.change(password, { target: { value: "synthetic-wrong-password" } });
    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));
    expect(password.value).toBe("");
    await waitFor(
      () => expect(screen.getByTestId("state").textContent).toContain("PASSWORD_INVALID"),
      { timeout: 45000 },
    );
    view.unmount();
    const recoveredView = render(fixture());
    await waitFor(
      () => {
        expect(screen.getByTestId("visibility").textContent).toBe("minimized");
        expect(screen.getByTestId("state").textContent).toContain(
          "needs_password:PASSWORD_INVALID",
        );
      },
      { timeout: 45000 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Show upload" }));
    fireEvent.click(screen.getByRole("button", { name: "Resume processing" }));
    fireEvent.change(screen.getByLabelText("PDF password"), {
      target: { value: syntheticPassword },
    });
    fireEvent.click(screen.getByRole("button", { name: "Unlock" }));
    await waitFor(
      () =>
        expect(screen.getByTestId("state").textContent).toContain("dom-encrypted.pdf:completed"),
      { timeout: 90000 },
    );
    const batches = await adapter.listBatches(new AbortController().signal);
    expect(batches).toHaveLength(1);
    expect(batches[0]?.status).toBe("completed");
    expect(
      batches[0]?.items.every(
        (item) => item.fileId && item.chunkCount && item.receivedBytes === item.totalBytes,
      ),
    ).toBe(true);
    expect(batches[0]?.items.every((item) => item.folderId && item.journal.length > 0)).toBe(true);
    expect(
      batches[0]?.items
        .find((item) => item.fileName === "dom-encrypted.pdf")
        ?.journal.some((e) => e.reasonCode === "PASSWORD_INVALID"),
    ).toBe(true);
    expect(
      batches[0]?.items.every((item) =>
        item.journal.every((e) => e.durationMs === null || e.durationMs >= 0),
      ),
    ).toBe(true);
    expect(screen.queryByRole("region", { name: "Import summary" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "View summary" }));
    expect(screen.getByRole("region", { name: "Import summary" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "View Import History" }));
    expect(screen.getByTestId("view-action").textContent).toBe(`history:${batches[0]?.id}`);
    recoveredView.unmount();
    const cancelFile = new NodeFile(["Disposable cancel case"], "dom-cancel.txt", {
      type: "text/plain",
    });
    const waiting = await adapter.createBatch({
      files: [{ id: crypto.randomUUID(), file: cancelFile as unknown as File }],
      idempotencyKey: crypto.randomUUID(),
      signal: new AbortController().signal,
    });
    expect(waiting.batch.items[0]?.status).toBe("waiting_upload");
    render(fixture());
    await waitFor(() => expect(screen.getByTestId("visibility").textContent).toBe("minimized"), {
      timeout: 45000,
    });
    fireEvent.click(screen.getByRole("button", { name: "Show upload" }));
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/u }));
    await waitFor(
      () => expect(screen.getByTestId("state").textContent).toContain("dom-cancel.txt:canceled"),
      { timeout: 45000 },
    );
    const canceled = await adapter.getBatch(waiting.batch.id, new AbortController().signal);
    expect(canceled.status).toBe("canceled");
    expect(canceled.items[0]?.uploadStatus).toBe("canceled");
    expect(
      canceled.items[0]?.journal.filter((e) => e.stage === "upload" && e.status === "canceled"),
    ).toHaveLength(1);
    expect(
      canceled.items[0]?.journal.some((e) => e.stage === "indexing" && e.status === "skipped"),
    ).toBe(true);
  }, 240000);
});
