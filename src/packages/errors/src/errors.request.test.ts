import { describe, expect, it } from "vitest";
import { z } from "zod";

import { rpcProcedureInput } from "./errors.request.js";

describe("rpcProcedureInput", () => {
  it("validates query params and body in schema", () => {
    const def = rpcProcedureInput({
      query: z.object({ page: z.coerce.number().default(1) }),
      body: z.object({ name: z.string() }),
    });

    const parsed = def.schema.parse({ body: { name: "a" } });
    expect(parsed.query).toEqual({ page: 1 });
    expect(parsed.params).toEqual({});
    expect(parsed.body).toEqual({ name: "a" });
  });

  it("does not include headers in client schema", () => {
    const def = rpcProcedureInput({ body: z.object({}) });
    expect(
      def.schema.safeParse({ query: {}, params: {}, body: {}, headers: { auth: "evil" } }).success,
    ).toBe(false);
  });
});
