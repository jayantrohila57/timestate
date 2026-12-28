import type { z } from "zod";
import type { TimestateResponse } from "./errors.response.js";
import type { Result } from "./errors.types.js";

import { ERROR_CODES } from "./errors.codes.js";
import { failed } from "./errors.response.js";
import { fail, ok } from "./errors.result.js";

export function parseInput<T>(schema: z.ZodType<T>, input: unknown): Result<T> {
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    return ok(parsed.data);
  }

  const messages = parsed.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
    return `${path}${issue.message}`;
  });

  return fail({
    code: ERROR_CODES.VALIDATION_FAILED,
    message: messages[0] ?? "Validation failed",
  });
}

export function validationFailedFromZod(zodError: z.ZodError): TimestateResponse<never> {
  const parts = zodError.issues.map((issue) => {
    const path = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
    return `${path}${issue.message}`;
  });
  const message = parts[0] ?? "Validation failed";
  return failed(message, {
    code: ERROR_CODES.VALIDATION_FAILED,
    details: { issues: zodError.issues, messages: parts },
  });
}

export function problemToFailed(problem: {
  code: string;
  message: string;
}): TimestateResponse<never> {
  return failed(problem.message, { code: problem.code });
}
