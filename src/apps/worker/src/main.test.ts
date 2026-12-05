import type { Server } from "node:http";
import { describe, expect, it, vi } from "vitest";
import * as env from "./env.js";
import { main } from "./main.js";
import * as server from "./server.js";

describe("main", () => {
  it("logs the worker message and listens", () => {
    vi.spyOn(env, "loadWorkerEnv").mockReturnValue({
      NODE_ENV: "test",
      WORKER_MESSAGE: "hello world",
      PORT: 4002,
    });
    const listen = vi.fn();
    vi.spyOn(server, "createWorkerServer").mockReturnValue({ listen } as unknown as Server);
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    main();
    expect(listen).toHaveBeenCalledWith(4002);
    expect(log).toHaveBeenCalledWith("hello world");
    log.mockRestore();
  });
});
