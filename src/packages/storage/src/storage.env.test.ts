import { describe, expect, it } from "vitest";

import { s3ClientConfigSchema } from "./storage.env.js";

describe("s3ClientConfigSchema", () => {
  it("parses a MinIO-style config", () => {
    expect(
      s3ClientConfigSchema.parse({
        endpoint: "http://localhost:4004",
        accessKeyId: "timestate",
        secretAccessKey: "localdev",
      }),
    ).toEqual({
      endpoint: "http://localhost:4004",
      region: "us-east-1",
      accessKeyId: "timestate",
      secretAccessKey: "localdev",
      forcePathStyle: true,
    });
  });

  it("rejects invalid endpoint", () => {
    expect(() =>
      s3ClientConfigSchema.parse({
        endpoint: "not-a-url",
        accessKeyId: "a",
        secretAccessKey: "b",
      }),
    ).toThrow();
  });
});
