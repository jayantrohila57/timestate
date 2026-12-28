import { describe, expect, it } from "vitest";

import { createPgBossConfigSchema, queueConnectionSchema } from "./queue.env.js";

describe("queueConnectionSchema", () => {
  it("accepts postgresql URLs", () => {
    const url = "postgresql://timestate:localdev@localhost:4003/timestate";
    expect(queueConnectionSchema.parse(url)).toBe(url);
  });

  it("rejects non-postgres URLs", () => {
    expect(() => queueConnectionSchema.parse("https://example.com")).toThrow();
  });
});

describe("createPgBossConfigSchema", () => {
  it("parses connection string with optional boss options", () => {
    const parsed = createPgBossConfigSchema.parse({
      connectionString: "postgresql://user:pass@localhost/db",
      boss: { schema: "pgboss" },
    });
    expect(parsed.boss).toEqual({ schema: "pgboss" });
  });
});
