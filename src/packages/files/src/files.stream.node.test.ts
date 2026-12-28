import { Readable } from "node:stream";

import { describe, expect, it } from "vitest";

import { readStreamChunks } from "./files.stream.node.js";

describe("readStreamChunks", () => {
  it("yields fixed-size chunks", async () => {
    const data = Uint8Array.from([1, 2, 3, 4, 5]);
    const stream = Readable.from([data]);
    const chunks: Uint8Array[] = [];
    for await (const chunk of readStreamChunks(stream, 2)) {
      chunks.push(chunk);
    }
    expect(chunks).toHaveLength(3);
    expect(chunks[0]).toEqual(Uint8Array.from([1, 2]));
  });
});
