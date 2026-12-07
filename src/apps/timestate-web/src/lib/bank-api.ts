import type { DisplayPreferences, SupportedLocale } from "@timestate/feature-intl";
import {
  type BankCreateBody,
  type BankRecord,
  bankCreateBodySchema,
  bankRecordSchema,
  listBanksDataSchema,
} from "@timestate/module-bank/schemas";
import { BankApiError, envelopeFeedbackMessage, isEnvelopeSuccess } from "@/lib/envelope-feedback";
import { timestateRpcCall } from "@/lib/timestate-client";

export async function fetchBankList(preferences: DisplayPreferences) {
  const envelope = await timestateRpcCall("bank/list", { body: {} }, preferences);
  if (!isEnvelopeSuccess(envelope)) {
    throw new BankApiError(
      envelopeFeedbackMessage(preferences, envelope),
      envelope.error?.code ?? "FAILED",
      envelope.error?.details,
    );
  }

  const parsed = listBanksDataSchema.safeParse(envelope.data);
  if (!parsed.success) {
    throw new BankApiError("Missing list data.", "INVALID_RESPONSE");
  }
  return parsed.data.items;
}

export async function createBank(
  preferences: DisplayPreferences,
  body: BankCreateBody,
): Promise<BankRecord> {
  const parsed = bankCreateBodySchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new BankApiError(issue?.message ?? "Validation failed.", "VALIDATION_ERROR", {
      key: issue?.message,
    });
  }

  const envelope = await timestateRpcCall("bank/create", { body: parsed.data }, preferences);
  if (!isEnvelopeSuccess(envelope)) {
    throw new BankApiError(
      envelopeFeedbackMessage(preferences, envelope),
      envelope.error?.code ?? "FAILED",
      envelope.error?.details,
    );
  }

  const record = bankRecordSchema.safeParse(envelope.data);
  if (!record.success) {
    throw new BankApiError("Missing bank record.", "INVALID_RESPONSE");
  }
  return record.data;
}

export function bankQueryKey(locale: SupportedLocale, userId: string | null) {
  return ["banks", locale, userId] as const;
}
