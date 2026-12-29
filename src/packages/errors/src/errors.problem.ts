import type { TimestateProblem } from "./errors.types.js";

import { z } from "zod";

export const timestateProblemSchema = z.object({
  code: z.string(),
  message: z.string(),
});

export const okOrProblemSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), problem: timestateProblemSchema }),
]);

/** Unknown errors may contain database queries, document text or credentials. Never expose them. */
export function fromUnknown(_err: unknown, fallbackCode = "UNEXPECTED"): TimestateProblem {
  return { code: fallbackCode, message: "An unexpected error occurred" };
}

export function toProblem(code: string, message: string, _err?: unknown): TimestateProblem {
  return { code, message };
}
