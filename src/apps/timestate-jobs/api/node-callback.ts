import type { IncomingMessage, ServerResponse } from "node:http";

const MAX_CALLBACK_BYTES = 1024 * 1024;

/** Vercel's Node backend invokes req/res; the Queue SDK expects a Web Request. */
export function createNodeQueueCallback(callback: (request: Request) => Promise<Response>) {
  return async function handler(request: IncomingMessage, response: ServerResponse) {
    try {
      if (request.method !== "POST") {
        response.writeHead(405, { allow: "POST", "cache-control": "no-store" });
        response.end();
        return;
      }
      const headers = new Headers();
      for (const [key, value] of Object.entries(request.headers)) {
        if (Array.isArray(value)) for (const part of value) headers.append(key, part);
        else if (value !== undefined) headers.set(key, value);
      }
      const chunks: Buffer[] = [];
      let length = 0;
      for await (const part of request) {
        const bytes = Buffer.isBuffer(part) ? part : Buffer.from(part);
        length += bytes.length;
        if (length > MAX_CALLBACK_BYTES) {
          response.writeHead(413, { "cache-control": "no-store" });
          response.end();
          return;
        }
        chunks.push(bytes);
      }
      const result = await callback(
        new Request("https://queue.internal/index", {
          method: "POST",
          headers,
          body: new Uint8Array(Buffer.concat(chunks)),
        }),
      );
      const responseHeaders: Record<string, string> = {};
      for (const [key, value] of result.headers) responseHeaders[key] = value;
      response.writeHead(result.status, responseHeaders);
      response.end(Buffer.from(await result.arrayBuffer()));
    } catch {
      if (!response.headersSent) response.writeHead(500, { "cache-control": "no-store" });
      response.end();
    }
  };
}
