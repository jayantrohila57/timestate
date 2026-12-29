import type { Db } from "./db.types.js";

import { describe, expect, it, vi } from "vitest";

import { finishUserAiCall } from "./db.ai.js";
import { rateLimitWaitMs } from "./db.ai-rate-limit.js";

const empty = {
  lastStartAgeMs: null,
  active: 0,
  lastRejectionAgeMs: null,
  retryNotBeforeDelayMs: null,
};
describe("distributed rate gate", () => {
  it("admits idle calls and paces a recent start", () => {
    expect(rateLimitWaitMs(empty)).toBe(0);
    expect(rateLimitWaitMs({ ...empty, lastStartAgeMs: 1000 })).toBe(5000);
  });
  it("limits concurrent calls and preserves provider-wide response cooldown", () => {
    expect(rateLimitWaitMs({ ...empty, active: 2 })).toBe(6000);
    expect(rateLimitWaitMs({ ...empty, lastRejectionAgeMs: 20_000 })).toBe(40_000);
    expect(rateLimitWaitMs({ ...empty, retryNotBeforeDelayMs: 120_000 })).toBe(120_000);
    expect(
      rateLimitWaitMs({ ...empty, lastRejectionAgeMs: 80_000, retryNotBeforeDelayMs: -1 }),
    ).toBe(0);
  });
});

describe("rate-limited usage accounting", () => {
  it("releases a rejected reservation without inventing consumed tokens", async () => {
    const values = vi.fn().mockReturnValue({ onConflictDoNothing: vi.fn() });
    const db = { insert: vi.fn().mockReturnValue({ values }) } as unknown as Db;
    const retryNotBefore = new Date(Date.now() + 120000);
    await finishUserAiCall(
      db,
      {
        callId: "synthetic",
        ownerId: "owner",
        provider: "gateway",
        model: "example",
        module: "upload",
        operation: "embedding.index",
        reservedTokens: 8192,
      },
      {
        outcome: "rate_limited",
        inputTokens: null,
        outputTokens: null,
        elapsedMs: 30,
        retryNotBefore,
      },
    );
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        chargedTokens: 0,
        inputTokens: null,
        outputTokens: null,
        outcome: "rate_limited",
        retryNotBefore,
      }),
    );
  });
});
