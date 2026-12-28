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
    if (key !== "set-cookie") reply.header(key, value);
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length) reply.header("set-cookie", cookies);
  const body = Buffer.from(await response.arrayBuffer());
  reply.send(body.length === 0 ? undefined : body);
}

export function isTrustedLocalMcpRequest(
  request: FastifyRequest,
  allowedOrigins: readonly string[] = [],
): boolean {
  const peer = request.raw.socket.remoteAddress;
  const host = request.headers.host ?? "";
  const origin = request.headers.origin;
  return (
    (peer === "::1" || peer === "127.0.0.1" || peer === "::ffff:127.0.0.1") &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/u.test(host) &&
    (!origin || allowedOrigins.includes(origin) || origin === `${request.protocol}://${host}`)
  );
}
