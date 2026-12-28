import type { z } from "zod";

import { type DisplayPreferences, localizeErrorMessage } from "@timestate/feature-intl";
import {
  ERROR_CODES,
  isTimestateResponse,
  type TimestateResponse,
} from "@timestate/packages-errors";

import { parseTimestateEnvelope } from "@/lib/timestate-client";

export class BankApiError extends Error {
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, code: string, details?: unknown) {
    super(message);
    this.name = "BankApiError";
    this.code = code;
    this.details = details;
  }
}

/** User-facing copy for envelope failures — prefers API `message`, then catalog `Errors.*`. */
export function envelopeFeedbackMessage(
  preferences: DisplayPreferences,
  envelope: TimestateResponse<unknown>,
): string {
  if (envelope.message.trim().length > 0) {
    return envelope.message;
  }

  const code = envelope.error?.code ?? ERROR_CODES.UNEXPECTED;
  return localizeErrorMessage(preferences, code, "Something went wrong");
}

export function isEnvelopeSuccess<T>(
  envelope: TimestateResponse<T>,
): envelope is TimestateResponse<T> & { status: "success"; data: T } {
  return envelope.status === "success" && envelope.data !== null;
}

function readEnvelopeFromPayload<T>(payload: unknown): TimestateResponse<T> {
  if (isTimestateResponse<T>(payload)) {
    return payload;
  }
  return parseTimestateEnvelope<T>(payload);
}

/** Parse a fetch `Response` into a validated success envelope or throw `BankApiError`. */
export async function parseEnvelopeResponse<T>(
  response: Response,
  dataSchema: z.ZodType<T>,
  preferences: DisplayPreferences,
): Promise<TimestateResponse<T> & { data: T }> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    const envelope: TimestateResponse<null> = {
      status: "error",
      message: "",
      data: null,
      error: { code: ERROR_CODES.MALFORMED_RESPONSE },
    };
    throw new BankApiError(
      envelopeFeedbackMessage(preferences, envelope),
      ERROR_CODES.MALFORMED_RESPONSE,
    );
  }

  const envelope = readEnvelopeFromPayload<T>(payload);
  if (envelope.status !== "success") {
    throw new BankApiError(
      envelopeFeedbackMessage(preferences, envelope),
      envelope.error?.code ?? "FAILED",
      envelope.error?.details,
    );
  }

  const parsed = dataSchema.safeParse(envelope.data);
  if (!parsed.success) {
    throw new BankApiError("Invalid response data.", "INVALID_RESPONSE");
  }

  return { ...envelope, data: parsed.data };
}
