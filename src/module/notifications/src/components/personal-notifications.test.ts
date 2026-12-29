import { describe, expect, it } from "vitest";

import { notificationPageOffset } from "./personal-notifications.js";

describe("notification inbox pagination", () => {
  it("corrects stale offsets after a read/unread filter removes the last page", () => {
    expect(notificationPageOffset(50, 25, 50)).toBe(25);
    expect(notificationPageOffset(25, 25, 25)).toBe(0);
    expect(notificationPageOffset(0, 25, 50)).toBe(0);
    expect(notificationPageOffset(53, 25, 50)).toBe(50);
    expect(notificationPageOffset(53, 25, 25)).toBe(25);
  });
});
