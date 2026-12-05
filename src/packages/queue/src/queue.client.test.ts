import { beforeEach, describe, expect, it, vi } from "vitest";

const start = vi.fn();
const stop = vi.fn();
const PgBossMock = vi.fn(function MockPgBoss(
  this: {
    connectionString?: string;
    start: typeof start;
    stop: typeof stop;
  },
  arg: string | { connectionString: string; schema?: string },
) {
  this.start = start;
  this.stop = stop;
  if (typeof arg === "string") {
    this.connectionString = arg;
  } else {
    this.connectionString = arg.connectionString;
  }
});

vi.mock("pg-boss", () => ({
  PgBoss: PgBossMock,
}));

describe("createPgBoss", () => {
  beforeEach(() => {
    PgBossMock.mockClear();
    start.mockReset().mockResolvedValue({});
    stop.mockReset().mockResolvedValue(undefined);
  });

  it("constructs with a connection string", async () => {
    const { createPgBoss, startPgBoss, stopPgBoss } = await import("./queue.client.js");
    const boss = createPgBoss("postgresql://localhost/db");
    expect(PgBossMock).toHaveBeenCalledWith("postgresql://localhost/db");
    await startPgBoss(boss as never);
    expect(start).toHaveBeenCalled();
    await stopPgBoss(boss as never);
    expect(stop).toHaveBeenCalled();
  });

  it("constructs with options", async () => {
    const { createPgBoss } = await import("./queue.client.js");
    createPgBoss({
      connectionString: "postgresql://localhost/db",
      boss: { schema: "custom" },
    });
    expect(PgBossMock).toHaveBeenCalledWith({
      connectionString: "postgresql://localhost/db",
      schema: "custom",
    });
  });
});
