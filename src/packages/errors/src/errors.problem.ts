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

export function fromUnknown(err: unknown, fallbackCode = "UNEXPECTED"): TimestateProblem {
  if (err instanceof Error) {
    return { code: fallbackCode, message: err.message };
  }
  return { code: fallbackCode, message: "An unexpected error occurred" };
}

export function toProblem(code: string, message: string, err?: unknown): TimestateProblem {
  if (err instanceof Error && err.message && err.message !== message) {
    return { code, message: `${message}: ${err.message}` };
  }
  return { code, message };
}
