import { failed, success } from "@timestate/packages-errors";

const sampleDate = "2026-01-01T00:00:00.000Z";

export const sessionSample = {
  id: "session-example",
  userId: "user-example",
  createdAt: sampleDate,
  updatedAt: sampleDate,
  expiresAt: "2026-02-01T00:00:00.000Z",
  active: true,
};

export function docs(summary: string, data: unknown) {
  return {
    summary,
    description:
      "Authenticated active administrator only. Sensitive credentials and raw session tokens are never exposed.",
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      unauthenticated: {
        summary: "Session required",
        value: failed("Unauthorized", { code: "UNAUTHORIZED" }),
      },
      forbidden: {
        summary: "Admin permission required",
        value: failed("Forbidden", { code: "FORBIDDEN" }),
      },
      invalid: {
        summary: "Invalid operation or lockout protection",
        value: failed("Operation rejected", { code: "VALIDATION_FAILED" }),
      },
      notFound: {
        summary: "Target not found",
        value: failed("User not found", { code: "NOT_FOUND" }),
      },
    },
  };
}
