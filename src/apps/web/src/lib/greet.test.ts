import { describe, expect, it } from "vitest";
import { greet } from "./greet.js";

describe("greet", () => {
  it("greets by name", () => {
    expect(greet("timestate")).toBe("hello, timestate");
  });
});
