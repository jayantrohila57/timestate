import type { ReactNode } from "react";
import type { useUserGet, useUserList } from "../queries/index.js";

import { ActionButton } from "@timestate/feature-action-kit";
import { Badge } from "@timestate/packages-ui/components/badge";
import { DataDate, DataDetails, DataPanel } from "@timestate/packages-ui/components/data-panel";

type UserQuery = ReturnType<typeof useUserGet>;
type UserListQuery = ReturnType<typeof useUserList>;
type User = NonNullable<UserQuery["data"]>;
export function UserStatus({ user }: { user: User }) {
  return (
    <Badge variant={user.suspended ? "error" : "success"}>
      {user.suspended ? "Suspended" : "Active"}
    </Badge>
  );
}
export function UserInventory({
  query,
  link,
  sessionLink,
}: {
  query: UserListQuery;
  link: (u: User) => ReactNode;
  sessionLink?: (u: User) => ReactNode;
}) {
  return (
    <DataPanel
      query={query}
      title={sessionLink ? "Select a user" : "Users"}
      description={
        sessionLink
          ? "Select a user to review their sessions."
          : "Recent registered accounts and their access."
      }
    >
      {(data) => (
        <>
          <div className="divide-y px-4">
            {data.items.map((u) => (
              <article
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div className="min-w-0">
                  <div className="font-medium">{link(u)}</div>
                  <p className="break-all text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  {u.roles.map((r) => (
                    <Badge variant="outline" key={r}>
                      {r}
                    </Badge>
                  ))}
                  <UserStatus user={u} />
                  {sessionLink ? (
                    sessionLink(u)
                  ) : (
                    <span className="text-muted-foreground">{u.activeSessions} sessions</span>
                  )}
                </div>
              </article>
            ))}
          </div>
          {data.items.length === 0 && (
            <p className="flex min-h-52 items-center justify-center text-muted-foreground">
              No users found.
            </p>
          )}
          <footer className="border-t px-4 py-2 text-muted-foreground">
            Showing {data.items.length} of {data.total} users. Full listing controls will be
            available later.
          </footer>
        </>
      )}
    </DataPanel>
  );
}
export function UserDetails({ query, actions }: { query: UserQuery; actions: ReactNode }) {
  return (
    <DataPanel query={query} title="User details" actions={actions}>
      {(u) => (
        <DataDetails
          entries={[
            { label: "Name", value: u.name },
            { label: "Email", value: u.email },
            { label: "Email verified", value: u.emailVerified ? "Yes" : "No" },
            { label: "Status", value: <UserStatus user={u} /> },
            { label: "Roles", value: u.roles.join(", ") },
            { label: "Active sessions", value: u.activeSessions },
            { label: "Created", value: <DataDate value={u.createdAt} /> },
            { label: "Updated", value: <DataDate value={u.updatedAt} /> },
            { label: "User ID", value: u.id },
          ]}
        />
      )}
    </DataPanel>
  );
}
export function UserAccess({
  query,
  self,
  onSuspend,
  onRestore,
}: {
  query: UserQuery;
  self: boolean;
  onSuspend: () => Promise<unknown>;
  onRestore: () => Promise<unknown>;
}) {
  return (
    <DataPanel
      query={query}
      title="Account access"
      description="Suspending an account revokes its existing sessions. Reactivating it does not restore sessions."
    >
      {(u) => (
        <>
          <DataDetails
            entries={[
              { label: "Name", value: u.name },
              { label: "Status", value: <UserStatus user={u} /> },
              { label: "Active sessions", value: u.activeSessions },
              { label: "Suspension reason", value: u.suspensionReason ?? "—" },
            ]}
          />
          <div className="border-t p-4">
            {self && (
              <p className="text-muted-foreground">
                You cannot change your own administrative access.
              </p>
            )}
            {!self && u.suspended && (
              <ActionButton
                appearance="outline"
                action={{
                  label: "Reactivate account",
                  confirmation: {
                    title: "Reactivate account",
                    description: `Reactivate ${u.name}? They must sign in again.`,
                    confirmLabel: "Confirm",
                  },
                  onAction: async () => {
                    await onRestore();
                  },
                }}
              />
            )}
            {!(self || u.suspended) && (
              <ActionButton
                appearance="outline"
                action={{
                  label: "Suspend account",
                  destructive: true,
                  confirmation: {
                    title: "Suspend account",
                    description: `Suspend ${u.name} and revoke all active sessions?`,
                    confirmLabel: "Confirm",
                  },
                  onAction: async () => {
                    await onSuspend();
                  },
                }}
              />
            )}
          </div>
        </>
      )}
    </DataPanel>
  );
}
