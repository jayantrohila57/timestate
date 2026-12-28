import { describe, expect, it } from "vitest";

import { ollamaBaseUrlSchema } from "./ollama.env.js";

describe("ollamaBaseUrlSchema", () => {
  it("strips a trailing slash", () => {
    expect(ollamaBaseUrlSchema.parse("http://localhost:4006/")).toBe("http://localhost:4006");
  });

  it("rejects invalid URLs", () => {
    expect(() => ollamaBaseUrlSchema.parse("not-a-url")).toThrow();
  });
});
