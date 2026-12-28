import { describe, expect, it } from "vitest";
import { z } from "zod";

import { failed, success, timestateResponseSchema } from "./errors.response.js";

describe("timestateResponseSchema", () => {
  const schema = timestateResponseSchema(z.object({ ok: z.literal(true) }));

  it("accepts success", () => {
    expect(schema.parse(success({ ok: true }))).toEqual({
      status: "success",
      message: "",
      data: { ok: true },
      error: null,
    });
  });

  it("accepts failed", () => {
    expect(schema.parse(failed("bad input", { code: "VALIDATION_FAILED" }))).toMatchObject({
      status: "failed",
      message: "bad input",
      error: { code: "VALIDATION_FAILED" },
    });
  });
});
