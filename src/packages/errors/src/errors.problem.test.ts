import { describe, expect, it } from "vitest";

import { fromUnknown, toProblem } from "./errors.problem.js";

describe("public error privacy", () => {
  it("never publishes raw exception data", () => {
    const privateError = new Error("private document, connection string, test secret");
    expect(fromUnknown(privateError)).toEqual({
      code: "UNEXPECTED",
      message: "An unexpected error occurred",
    });
    expect(toProblem("DB_FAILED", "Database unavailable", privateError)).toEqual({
      code: "DB_FAILED",
      message: "Database unavailable",
    });
  });
});
