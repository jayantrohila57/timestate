import { describe, expect, it, vi } from "vitest";
import * as env from "./env.js";
import { main } from "./main.js";

describe("main", () => {
  it("logs the worker message", () => {
    vi.spyOn(env, "loadWorkerEnv").mockReturnValue({
      NODE_ENV: "test",
      WORKER_MESSAGE: "hello world",
      PORT: 4002,
    });
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    main();
    expect(log).toHaveBeenCalledWith("hello world");
    log.mockRestore();
  });
});
