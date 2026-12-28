import { describe, expect, it, vi } from "vitest";

import { createOllamaClient } from "./ollama.client.js";
import { listOllamaModels } from "./ollama.models.js";

describe("listOllamaModels", () => {
  it("returns model names from /api/tags", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          models: [{ name: "embeddinggemma:300m" }, { name: "smollm2:135m-instruct-q4_0" }],
        }),
      }),
    );
    await expect(
      listOllamaModels(createOllamaClient({ baseUrl: "http://localhost:4006" })),
    ).resolves.toEqual(["embeddinggemma:300m", "smollm2:135m-instruct-q4_0"]);
    vi.unstubAllGlobals();
  });
});
