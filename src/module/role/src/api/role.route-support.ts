import { failed, success } from "@timestate/packages-errors";

const sampleDate = "2026-01-01T00:00:00.000Z";

export const userSample = {
  id: "user-example",
  name: "Example user",
  email: "user@example.invalid",
  emailVerified: false,
  roles: ["user"],
  suspended: false,
  suspensionReason: null,
  suspensionExpiresAt: null,
  activeSessions: 0,
  createdAt: sampleDate,
  updatedAt: sampleDate,
};

export const roleSample = { id: "user", permissions: ["list.file", "upload.file"] };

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
