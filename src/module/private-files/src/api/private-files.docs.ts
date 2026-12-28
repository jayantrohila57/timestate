import { failed, success } from "@timestate/packages-errors";

export function routeDocs(summary: string, sample: unknown, created: boolean) {
  return {
    summary,
    description: "Authenticated and permission-checked; all records are owner-scoped.",
    ...(created ? { successStatus: 201 as const } : {}),
    responseExamples: {
      success: { summary: "Successful operation", value: success(sample) },
      unauthorized: {
        summary: "Session required",
        value: failed("Unauthorized", { code: "UNAUTHORIZED" }),
      },
      forbidden: {
        summary: "Permission denied",
        value: failed("Forbidden", { code: "FORBIDDEN" }),
      },
      missing: { summary: "Not found", value: failed("Record not found", { code: "NOT_FOUND" }) },
      invalid: {
        summary: "Invalid request",
        value: failed("Invalid request", { code: "VALIDATION_FAILED" }),
      },
    },
  };
}
