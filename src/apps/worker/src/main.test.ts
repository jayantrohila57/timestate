import { describe, expect, it, vi } from "vitest";
import { main } from "./main.js";

describe("main", () => {
  it("logs hello world", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    main();
    expect(log).toHaveBeenCalledWith("hello world");
    log.mockRestore();
  });
});
