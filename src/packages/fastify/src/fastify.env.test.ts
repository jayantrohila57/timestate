import { describe, expect, it } from "vitest";

import { fastifyListenEnvSchema } from "./fastify.env.js";

describe("fastifyListenEnvSchema", () => {
  it("supplies defaults", () => {
    expect(fastifyListenEnvSchema.parse({})).toEqual({
      PORT: 4001,
      HOSTNAME: "0.0.0.0",
    });
  });
});
