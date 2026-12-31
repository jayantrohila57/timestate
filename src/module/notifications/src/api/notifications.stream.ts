import type { TimestateRpcContext } from "@timestate/packages-rpc";
import type { FastifyInstance, FastifyRequest } from "fastify";

import { failed } from "@timestate/packages-errors";
import { setSafeSpanFields, withSafeSpan } from "@timestate/packages-logger";

import { notificationsRepository as repo } from "../repositories/notifications.repository.js";

const maxStreams = 16;
let activeStreams = 0;
export function registerNotificationsStream(
  server: FastifyInstance,
  createContext: (request: FastifyRequest, traceAuth?: boolean) => Promise<TimestateRpcContext>,
) {
  server.get("/api/rest/notifications/stream", async (request, reply) => {
    const initial = await withSafeSpan(
      "notification.stream",
      { module: "notifications" },
      async (span) => {
        const result = await createContext(request, true);
        setSafeSpanFields(span, { outcome: result.user ? "authenticated" : "rejected" });
        return result;
      },
    );
    if (!initial.user)
      return reply.code(401).send(failed("Unauthorized", { code: "UNAUTHORIZED" }));
    if (!initial.permissionPolicy.can(initial.user, "stream.notification"))
      return reply.code(403).send(failed("Forbidden", { code: "FORBIDDEN" }));
    if (activeStreams >= maxStreams)
      return reply
        .code(429)
        .send(failed("Too many notification streams", { code: "RATE_LIMITED" }));
    let cursor = new Date(Date.now() - 60_000),
      id = "";
    const last = request.headers["last-event-id"];
    if (typeof last === "string") {
      const separator = last.indexOf("|");
      const date = new Date(last.slice(0, separator));
      const parsedId = last.slice(separator + 1);
      if (separator < 0 || !Number.isFinite(date.getTime()) || !/^[0-9a-f-]{36}$/u.test(parsedId))
        return reply
          .code(400)
          .send(failed("Invalid notification cursor", { code: "VALIDATION_FAILED" }));
      cursor = date;
      id = parsedId;
    }
    const ownerId = initial.user.id;
    activeStreams++;
    reply.header("content-type", "text/event-stream");
    reply.header("cache-control", "no-store");
    reply.header("x-accel-buffering", "no");
    reply.hijack();
    for (const [name, value] of Object.entries(reply.getHeaders())) {
      if (value !== undefined) reply.raw.setHeader(name, value);
    }
    reply.raw.writeHead(200);
    let closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      if (closed) return;
      closed = true;
      activeStreams--;
      if (timer) clearTimeout(timer);
      if (!reply.raw.writableEnded) reply.raw.end();
    };
    reply.raw.once("close", stop);
    const expires = Date.now() + 30_000;
    const poll = async () => {
      if (closed) return;
      try {
        if (Date.now() >= expires) {
          stop();
          return;
        }
        // Reauthorize every poll as before, without generating a span for every idle heartbeat.
        const ctx = await createContext(request, false);
        if (
          !ctx.user ||
          ctx.user.id !== ownerId ||
          !ctx.permissionPolicy.can(ctx.user, "stream.notification")
        ) {
          stop();
          return;
        }
        const rows = await repo.since(ctx.database.db, ownerId, cursor, id);
        for (const row of rows) {
          cursor = new Date(row.createdAt);
          id = row.id;
          if (
            !reply.raw.write(
              `id: ${row.createdAt}|${row.id}\nevent: notification\ndata: ${JSON.stringify(row)}\n\n`,
            )
          ) {
            stop();
            return;
          }
        }
        if (!(rows.length || reply.raw.write(": heartbeat\n\n"))) {
          stop();
          return;
        }
        timer = setTimeout(() => void poll(), rows.length ? 1000 : 2000);
      } catch {
        stop();
      }
    };
    reply.raw.write("retry: 1000\n\n");
    void poll();
  });
}
