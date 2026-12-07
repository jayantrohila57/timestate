import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import {
  type BankRecord,
  bankCreateBodySchema,
  bankRecordSchema,
  listBanksDataSchema,
} from "@timestate/module-bank/schemas";
import { failed, success, type TimestateResponse } from "@timestate/packages-errors";
import {
  actorCanCreate,
  actorCanList,
  parseFixtureActorFromHeaders,
  scopeBanksForActor,
} from "./bank-fixture-actor.js";
import { insertFixtureBank, listFixtureBanks } from "./bank-fixture-store.js";

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => {
      chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    });
    req.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      if (text.trim() === "") {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text) as unknown);
      } catch {
        reject(new Error("invalid json"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, body: TimestateResponse<unknown>) {
  res.statusCode = statusCode;
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function normalizeHeaders(req: IncomingMessage): Record<string, string | string[] | undefined> {
  return req.headers;
}

export async function handleBankFixtureRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const actor = parseFixtureActorFromHeaders(normalizeHeaders(req));
  const method = req.method?.toUpperCase() ?? "GET";

  if (method === "GET") {
    if (actor === null || !actorCanList(actor)) {
      sendJson(res, 200, failed("Please sign in to continue.", { code: "UNAUTHORIZED" }));
      return;
    }
    const scoped = scopeBanksForActor(actor, listFixtureBanks()) as BankRecord[];
    const data = listBanksDataSchema.parse({ items: scoped });
    sendJson(res, 200, success(data));
    return;
  }

  if (method === "POST") {
    if (actor === null) {
      sendJson(res, 200, failed("Please sign in to continue.", { code: "UNAUTHORIZED" }));
      return;
    }
    if (!actorCanCreate(actor)) {
      sendJson(res, 200, failed("You do not have permission to do that.", { code: "FORBIDDEN" }));
      return;
    }

    let parsedBody: unknown;
    try {
      parsedBody = await readJsonBody(req);
    } catch {
      sendJson(res, 200, failed("Invalid request body.", { code: "VALIDATION_ERROR" }));
      return;
    }

    const bodyResult = bankCreateBodySchema.safeParse(parsedBody);
    if (!bodyResult.success) {
      const firstIssue = bodyResult.error.issues[0];
      const fieldKey = firstIssue?.message ?? "validationFailed";
      sendJson(
        res,
        200,
        failed("Please fix the highlighted fields.", {
          code: "VALIDATION_ERROR",
          details: { field: firstIssue?.path[0] ?? "name", key: fieldKey },
        }),
      );
      return;
    }

    const record = bankRecordSchema.parse({
      id: randomUUID(),
      name: bodyResult.data.name,
      ownerId: actor.id,
      createdAt: new Date().toISOString(),
    });

    insertFixtureBank(record);
    sendJson(res, 200, success(record, "Bank created."));
    return;
  }

  sendJson(res, 200, failed("Not found.", { code: "NOT_FOUND" }));
}
