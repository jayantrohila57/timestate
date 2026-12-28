import type { useSessionList } from "../queries/index.js";

import { ActionButton } from "@timestate/feature-action-kit";
import { Badge } from "@timestate/packages-ui/components/badge";
import { DataDate, DataPanel } from "@timestate/packages-ui/components/data-panel";

export function SessionInventory({
  query,
  self,
  onRevoke,
  onRevokeAll,
}: {
  query: ReturnType<typeof useSessionList>;
  self: boolean;
  onRevoke: (id: string) => Promise<unknown>;
  onRevokeAll: () => Promise<unknown>;
}) {
  return (
    <DataPanel
      query={query}
      title="Active sessions"
      description="Review safe session timestamps and revoke access."
      actions={
        !self && (
          <ActionButton
            appearance="outline"
            action={{
              label: "Revoke all",
              disabled: !query.data?.total || query.isError || query.isPending,
              destructive: true,
              confirmation: {
                title: "Revoke all",
                description: "Revoke all sessions for this user? They must sign in again.",
                confirmLabel: "Confirm",
              },
              onAction: async () => {
                await onRevokeAll();
              },
            }}
          />
        )
      }
    >
      {(d) => (
        <>
          <div className="divide-y px-4">
            {d.items.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="space-y-1">
                  <div className="font-medium" title={r.id}>
                    Session {r.id.slice(0, 12)}…{" "}
                    <Badge variant={r.active ? "success" : "secondary"}>
                      {r.active ? "Active" : "Expired"}
                    </Badge>
                  </div>
                  <div className="text-muted-foreground">
                    Created <DataDate value={r.createdAt} /> · Expires{" "}
                    <DataDate value={r.expiresAt} />
                  </div>
                </div>
                {!self && r.active && (
                  <ActionButton
                    appearance="outline"
                    action={{
                      label: "Revoke",
                      destructive: true,
                      confirmation: {
                        title: "Revoke",
                        description:
                          "Revoke this session? The user must sign in again on this device.",
                        confirmLabel: "Confirm",
                      },
                      onAction: async () => {
                        await (() => onRevoke(r.id))();
                      },
                    }}
                  />
                )}
              </div>
            ))}
          </div>
          {d.items.length === 0 && (
            <p className="flex min-h-52 items-center justify-center text-muted-foreground">
              No active sessions.
            </p>
          )}
          <footer className="border-t px-4 py-2 text-muted-foreground">
            Showing {d.items.length} of {d.total} active sessions.
          </footer>
        </>
      )}
    </DataPanel>
  );
}
