import { describe, expect, it } from "vitest";

import { tryAsync } from "./errors.catch.js";
import { fail, isFail, isOk, ok } from "./errors.result.js";

describe("Result helpers", () => {
  it("ok and fail discriminate", () => {
    expect(isOk(ok(1))).toBe(true);
    expect(isFail(fail({ code: "X", message: "y" }))).toBe(true);
  });

  it("tryAsync returns fail when fn throws", async () => {
    const result = await tryAsync(
      async () => {
        throw new Error("boom");
      },
      () => ({ code: "TEST", message: "failed" }),
    );
    expect(result).toEqual({ ok: false, problem: { code: "TEST", message: "failed" } });
  });
});
