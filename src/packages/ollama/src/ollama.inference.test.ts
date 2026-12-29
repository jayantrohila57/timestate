import type { Db } from "@timestate/packages-db";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { finishUserAiCall, reserveUserAiCall } from "@timestate/packages-db";

import { classifyLocalOllama, embedLocalOllama } from "./ollama.inference.js";

vi.mock("@timestate/packages-db", () => ({
  reserveUserAiCall: vi.fn(),
  finishUserAiCall: vi.fn(),
}));
const input = {
  database: {} as Db,
  client: { baseUrl: "http://127.0.0.1:11434" },
  ownerId: "synthetic-owner",
  model: "synthetic-embedding",
  operation: "embedding.search" as const,
  texts: ["synthetic query"],
};
describe("metered local embedding", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(reserveUserAiCall).mockResolvedValue("reserved");
  });
  afterEach(() => vi.unstubAllGlobals());
  it.each(["AI_DISABLED", "AI_QUOTA_EXCEEDED"] as const)(
    "blocks %s before network dispatch",
    async (code) => {
      vi.mocked(reserveUserAiCall).mockResolvedValue(code);
      const fetch = vi.fn();
      vi.stubGlobal("fetch", fetch);
      await expect(embedLocalOllama(input)).rejects.toMatchObject({ code });
      expect(fetch).not.toHaveBeenCalled();
      expect(finishUserAiCall).not.toHaveBeenCalled();
    },
  );
  it("records actual input tokens once, with no prompt in the ledger", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ embeddings: [[0.1, 0.2]], prompt_eval_count: 5 })),
      );
    vi.stubGlobal("fetch", fetch);
    expect(await embedLocalOllama(input)).toEqual([[0.1, 0.2]]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(reserveUserAiCall).toHaveBeenCalledWith(
      input.database,
      expect.objectContaining({
        reservedTokens: 2048,
        ownerId: input.ownerId,
        operation: input.operation,
      }),
    );
    expect(finishUserAiCall).toHaveBeenCalledTimes(1);
    expect(finishUserAiCall).toHaveBeenCalledWith(
      input.database,
      expect.not.objectContaining({ texts: input.texts }),
      expect.objectContaining({ outcome: "success", inputTokens: 5, outputTokens: null }),
    );
  });
  it("preserves unknown counters and error outcome if provider unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    await expect(embedLocalOllama(input)).rejects.toThrow("EMBEDDING_UNAVAILABLE");
    expect(finishUserAiCall).toHaveBeenCalledWith(
      input.database,
      expect.anything(),
      expect.objectContaining({ outcome: "error", inputTokens: null, outputTokens: null }),
    );
  });
  it("rejects non-local provider without reserving or dispatching", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(
      embedLocalOllama({ ...input, client: { baseUrl: "https://example.invalid" } }),
    ).rejects.toThrow("LOCAL_EMBEDDING_REQUIRED");
    expect(reserveUserAiCall).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("metered local document classification", () => {
  const classification = {
    database: {} as Db,
    client: { baseUrl: "http://127.0.0.1:11434" },
    ownerId: "qa-owner",
    model: "qwen3:0.6b",
    candidate: "bank_accounts",
    description: "Bank accounts",
    text: "Synthetic bank account statement",
    workflowId: "qa-batch",
    itemId: "qa-item",
  };
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(reserveUserAiCall).mockResolvedValue("reserved");
  });
  afterEach(() => vi.unstubAllGlobals());
  it.each(["bank_accounts", "unknown"])(
    "meters actual input/output and validates %s",
    async (route) => {
      const fetch = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            response: JSON.stringify({ route }),
            prompt_eval_count: 100,
            eval_count: 12,
          }),
        ),
      );
      vi.stubGlobal("fetch", fetch);
      expect(await classifyLocalOllama(classification)).toBe(route === "bank_accounts");
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0]?.[0].pathname).toBe("/api/generate");
      expect(reserveUserAiCall).toHaveBeenCalledWith(
        classification.database,
        expect.objectContaining({
          operation: "document.classification",
          workflowId: "qa-batch",
          itemId: "qa-item",
        }),
      );
      expect(finishUserAiCall).toHaveBeenCalledWith(
        classification.database,
        expect.not.objectContaining({ text: classification.text }),
        expect.objectContaining({ outcome: "success", inputTokens: 100, outputTokens: 12 }),
      );
    },
  );
  it("rejects arbitrary route and records failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            response: '{"route":"../../foreign-folder"}',
            prompt_eval_count: 11,
            eval_count: 2,
          }),
        ),
      ),
    );
    await expect(classifyLocalOllama(classification)).rejects.toThrow(
      "INVALID_CLASSIFICATION_RESULT",
    );
    expect(finishUserAiCall).toHaveBeenCalledWith(
      classification.database,
      expect.anything(),
      expect.objectContaining({ outcome: "error" }),
    );
  });
  it("respects disabled AI without provider dispatch", async () => {
    vi.mocked(reserveUserAiCall).mockResolvedValue("AI_DISABLED");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    await expect(classifyLocalOllama(classification)).rejects.toMatchObject({
      code: "AI_DISABLED",
    });
    expect(fetch).not.toHaveBeenCalled();
  });
});
