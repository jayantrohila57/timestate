import { type DisplayPreferences, localizeErrorMessage } from "@timestate/feature-intl";
import { ERROR_CODES, type TimestateResponse } from "@timestate/packages-errors";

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
