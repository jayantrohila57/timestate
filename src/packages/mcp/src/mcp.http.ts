import type { FastifyReply, FastifyRequest } from "fastify";

export function fastifyRequestToWebRequest(request: FastifyRequest): Request {
  const host = request.headers.host ?? "localhost";
  const url = `${request.protocol}://${host}${request.url}`;
  const headers = new Headers();

  for (const [key, value] of Object.entries(request.headers)) {
    if (value === undefined) {
      continue;
    }
    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }

  const init: RequestInit = { method: request.method, headers };
  if (request.method !== "GET" && request.method !== "HEAD") {
    const body = request.body;
    if (body !== undefined && body !== null) {
      if (typeof body === "string") {
        init.body = body;
      } else if (body instanceof Buffer) {
        init.body = body;
      } else {
        init.body = JSON.stringify(body);
        if (!headers.has("content-type")) {
          headers.set("content-type", "application/json");
        }
      }
    }
  }

  return new Request(url, init);
}

export async function sendWebResponseToFastify(
  reply: FastifyReply,
  response: Response,
): Promise<void> {
  reply.status(response.status);
  for (const [key, value] of response.headers.entries()) {
    reply.header(key, value);
  }
  const body = Buffer.from(await response.arrayBuffer());
  reply.send(body.length === 0 ? undefined : body);
}
