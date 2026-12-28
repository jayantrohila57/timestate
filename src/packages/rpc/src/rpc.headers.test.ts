import { describe, expect, it } from "vitest";

import { readRpcRequestHeaders } from "./rpc.headers.js";

describe("readRpcRequestHeaders", () => {
  it("lowercases header names", () => {
    const headers = readRpcRequestHeaders({
      headers: { "X-Request-Id": "abc", Authorization: "Bearer t" },
    } as unknown as import("node:http").IncomingMessage);

    expect(headers).toEqual({
      "x-request-id": "abc",
      authorization: "Bearer t",
    });
  });
});
