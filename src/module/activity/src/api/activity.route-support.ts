import { failed, success } from "@timestate/packages-errors";

export const sample = {
  id: "audit-example",
  actionId: "create.folder",
  actorId: "user-example",
  targetType: "folder",
  targetId: "example-folder",
  executionId: "request-example",
  occurredAt: "2026-01-01T00:00:00.000Z",
  outcome: "success",
  code: null,
};

export function docs(summary: string, value: unknown) {
  return {
    summary,
    description: "Authenticated, permission-checked and scoped.",
    responseExamples: {
      success: { summary: "Success", value: success(value) },
      forbidden: { summary: "Forbidden", value: failed("Forbidden", { code: "FORBIDDEN" }) },
      notFound: { summary: "Not found", value: failed("Not found", { code: "NOT_FOUND" }) },
    },
  };
}
