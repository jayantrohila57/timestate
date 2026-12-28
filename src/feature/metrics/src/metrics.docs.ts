import { failed, success } from "@timestate/packages-errors";

export function metricRouteDocs(domain: string) {
  return {
    summary: `${domain} stats`,
    description: "UTC zero-filled buckets and exact decimal bytes",
    responseExamples: {
      success: {
        summary: "Success",
        value: success({
          domain,
          from: "2026-01-01T00:00:00.000Z",
          to: "2026-01-02T00:00:00.000Z",
          bucket: "day",
          totalCount: 0,
          totalBytes: "0",
          series: [{ key: "2026-01-01T00:00:00.000Z", count: 0, bytes: "0" }],
          breakdown: [],
        }),
      },
      forbidden: { summary: "Forbidden", value: failed("Forbidden", { code: "FORBIDDEN" }) },
      invalid: {
        summary: "Invalid range",
        value: failed("Invalid date range", { code: "VALIDATION_FAILED" }),
      },
    },
  };
}
