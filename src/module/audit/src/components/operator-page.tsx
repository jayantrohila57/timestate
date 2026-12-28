import type { ReactNode } from "react";
import type { useAuditGet, useAuditList } from "../queries/index.js";

import { Badge } from "@timestate/packages-ui/components/badge";
import { DataDate, DataDetails, DataPanel } from "@timestate/packages-ui/components/data-panel";

type AuditQuery = ReturnType<typeof useAuditList>;
type AuditRecord = NonNullable<AuditQuery["data"]>["items"][number];
function Outcome({ outcome }: { outcome: AuditRecord["outcome"] }) {
  const variants = { success: "success", failed: "warning", error: "error" } as const;
  return <Badge variant={outcome ? variants[outcome] : "secondary"}>{outcome ?? "Unknown"}</Badge>;
}
export function AuditInventory({
  query,
  link,
}: {
  query: AuditQuery;
  link: (record: AuditRecord) => ReactNode;
}) {
  return (
    <DataPanel
      query={query}
      title="Recent audit events"
      description="Recorded administrative and application actions."
    >
      {(d) => (
        <>
          <div className="divide-y px-4">
            {d.items.map((r) => (
              <article
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <div className="font-medium">{link(r)}</div>
                  <p className="text-muted-foreground">
                    {r.targetType ?? "System"} · <DataDate value={r.occurredAt} />
                  </p>
                </div>
                <Outcome outcome={r.outcome} />
              </article>
            ))}
          </div>
          {d.items.length === 0 && (
            <p className="flex min-h-52 items-center justify-center text-muted-foreground">
              No audit events found.
            </p>
          )}
          <footer className="border-t px-4 py-2 text-muted-foreground">
            Showing {d.items.length} of {d.total} events. Full listing controls will be available
            later.
          </footer>
        </>
      )}
    </DataPanel>
  );
}
export function AuditDetails({ query }: { query: ReturnType<typeof useAuditGet> }) {
  return (
    <DataPanel query={query} title="Audit record">
      {(r) => (
        <>
          <DataDetails
            entries={[
              { label: "Action", value: r.actionId },
              { label: "Outcome", value: <Outcome outcome={r.outcome} /> },
              { label: "Actor", value: r.actorId ?? "System" },
              { label: "Target type", value: r.targetType ?? "—" },
              { label: "Target ID", value: r.targetId ?? "—" },
              { label: "Occurred", value: <DataDate value={r.occurredAt} /> },
              { label: "Code", value: r.code ?? "—" },
              { label: "Execution ID", value: r.executionId ?? "—" },
            ]}
          />
          {(r.before || r.after) && (
            <div className="grid gap-3 border-t p-4 sm:grid-cols-2">
              {[
                ["Before", r.before],
                ["After", r.after],
              ].map(([label, data]) => (
                <div key={String(label)}>
                  <h3 className="mb-2 font-medium">{String(label)}</h3>
                  <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
                    {JSON.stringify(data, null, 2) ?? "—"}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DataPanel>
  );
}
