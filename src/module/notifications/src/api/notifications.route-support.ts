import { failed, success } from "@timestate/packages-errors";

export const sample = {
  id: "00000000-0000-4000-8000-000000000001",
  kind: "upload.initiated",
  message: "Upload initiated",
  targetId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  readAt: null,
};

export function docs(summary: string, data: unknown) {
  return {
    summary,
    description: "Owner-scoped authenticated inbox",
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      forbidden: { summary: "Forbidden", value: failed("Forbidden", { code: "FORBIDDEN" }) },
      notFound: {
        summary: "Not found",
        value: failed("Notification not found", { code: "NOT_FOUND" }),
      },
    },
  };
}
