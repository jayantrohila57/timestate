import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";

import { loadAppEnv } from "./config.client.js";

const schema = z.object({
  FOO: z.string().default("from-default"),
});

describe("loadAppEnv", () => {
  const originalFoo = process.env["FOO"];

  afterEach(() => {
    if (originalFoo === undefined) {
      delete process.env["FOO"];
    } else {
      process.env["FOO"] = originalFoo;
    }
  });

  it("reads values from the app .env file", () => {
    const root = mkdtempSync(join(tmpdir(), "timestate-env-"));
    writeFileSync(join(root, ".env"), "FOO=from-file\n");
    delete process.env["FOO"];

    expect(loadAppEnv(schema, { rootDir: root }).FOO).toBe("from-file");
  });

  it("lets process.env override the file", () => {
    const root = mkdtempSync(join(tmpdir(), "timestate-env-"));
    writeFileSync(join(root, ".env"), "FOO=from-file\n");
    process.env["FOO"] = "from-process";

    expect(loadAppEnv(schema, { rootDir: root }).FOO).toBe("from-process");
  });
});
