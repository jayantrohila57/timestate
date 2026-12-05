import { describe, expect, it } from "vitest";
import { pingService } from "./ping.service.js";

describe("pingService", () => {
  it("returns pong", () => {
    expect(pingService.pong()).toEqual({ pong: true });
  });
});
