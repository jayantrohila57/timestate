import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { appMeta, auditLog, authUser } from "./db.schema.js";

describe("schema", () => {
  it("defines app_meta table", () => {
    expect(getTableName(appMeta)).toBe("app_meta");
  });

  it("defines audit_log table", () => {
    expect(getTableName(auditLog)).toBe("audit_log");
  });

  it("defines Better Auth user table", () => {
    expect(getTableName(authUser)).toBe("user");
  });
});
