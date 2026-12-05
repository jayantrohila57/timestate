import { describe, expect, it, vi } from "vitest";

vi.mock("./health.repository.js", () => ({
  healthRepository: {
    ping: vi.fn().mockResolvedValue(undefined),
  },
}));

describe("ai healthService", () => {
  it("returns ok when Ollama ping succeeds", async () => {
    const { healthService } = await import("./health.service.js");
    await expect(
      healthService.check({ ollama: { baseUrl: "http://localhost:4006" } } as never),
    ).resolves.toEqual({ ok: true });
  });
});
