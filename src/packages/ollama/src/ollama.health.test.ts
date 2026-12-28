import { describe, expect, it, vi } from "vitest";

import { createOllamaClient } from "./ollama.client.js";
import { pingOllama } from "./ollama.health.js";

describe("pingOllama", () => {
  it("returns ok when /api/tags succeeds", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    await expect(
      pingOllama(createOllamaClient({ baseUrl: "http://ollama:11434" })),
    ).resolves.toEqual({ ok: true, value: undefined });
    expect(fetch).toHaveBeenCalledWith("http://ollama:11434/api/tags");
    vi.unstubAllGlobals();
  });

  it("returns problem when /api/tags fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    const result = await pingOllama(createOllamaClient({ baseUrl: "http://localhost:4006" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problem.code).toBe("OLLAMA_PING_FAILED");
    }
    vi.unstubAllGlobals();
  });
});
