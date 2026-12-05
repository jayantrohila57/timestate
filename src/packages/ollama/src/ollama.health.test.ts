import { describe, expect, it, vi } from "vitest";
import { createOllamaClient } from "./ollama.client.js";
import { pingOllama } from "./ollama.health.js";

describe("pingOllama", () => {
  it("resolves when /api/tags succeeds", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    await expect(
      pingOllama(createOllamaClient({ baseUrl: "http://ollama:11434" })),
    ).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledWith("http://ollama:11434/api/tags");
    vi.unstubAllGlobals();
  });

  it("rejects when /api/tags fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(
      pingOllama(createOllamaClient({ baseUrl: "http://localhost:4006" })),
    ).rejects.toThrow(/503/);
    vi.unstubAllGlobals();
  });
});
