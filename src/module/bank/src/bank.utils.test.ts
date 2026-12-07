import { describe, expect, it } from "vitest";
import { BANK_ROLES } from "./bank.constants.js";
import { callerIsAdmin, toBankRecord } from "./bank.utils.js";

describe("bank.utils", () => {
  it("maps repository rows to API records", () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    expect(
      toBankRecord({
        id: "id-1",
        name: "Example",
        ownerId: "owner-1",
        createdAt,
      }),
    ).toEqual({
      id: "id-1",
      name: "Example",
      ownerId: "owner-1",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
  });

  it("detects admin callers", () => {
    expect(callerIsAdmin([BANK_ROLES.admin])).toBe(true);
    expect(callerIsAdmin([BANK_ROLES.viewer])).toBe(false);
  });
});
