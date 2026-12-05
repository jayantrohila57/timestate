import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { appMeta } from "./db.schema.js";

describe("schema", () => {
  it("defines app_meta table", () => {
    expect(getTableName(appMeta)).toBe("app_meta");
  });
});
