import type { ReactNode } from "react";
import type { useRoleGet, useRoleList } from "../queries/index.js";

import { useState } from "react";

import { ActionButton } from "@timestate/feature-action-kit";
import { DataPanel } from "@timestate/packages-ui/components/data-panel";
import { ToggleGroup, ToggleGroupItem } from "@timestate/packages-ui/components/toggle-group";

const roles = ["admin", "user", "viewer"] as const;
type Role = (typeof roles)[number];
type RoleListQuery = ReturnType<typeof useRoleList>;
export function RoleInventory({
  query,
  link,
}: {
  query: RoleListQuery;
  link: (id: Role) => ReactNode;
}) {
  return (
    <DataPanel
      query={query}
      title="Roles"
      description="Canonical roles are defined by the permission registry."
    >
      {(d) => (
        <div className="divide-y px-4">
          {d.items.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 py-3">
              <div className="font-medium">{link(r.id)}</div>
              <span className="text-muted-foreground">{r.permissions.length} granted actions</span>
            </div>
          ))}
        </div>
      )}
    </DataPanel>
  );
}
export function RolePermissions({ query }: { query: ReturnType<typeof useRoleGet> }) {
  return (
    <DataPanel
      query={query}
      title="Role permissions"
      description="Read-only registry-defined privileges."
    >
      {(r) => (
        <ul className="divide-y px-4">
          {r.permissions.map((p) => (
            <li key={p} className="py-2.5">
              {p}
            </li>
          ))}
        </ul>
      )}
    </DataPanel>
  );
}
export function RoleAssignment({
  name,
  current,
  self,
  onSave,
}: {
  name: string;
  current: readonly string[];
  self: boolean;
  onSave: (roles: Role[]) => Promise<unknown>;
}) {
  const [selected, setSelected] = useState<Role[]>(roles.filter((r) => current.includes(r)));
  const changed = selected.length !== current.length || selected.some((r) => !current.includes(r));
  return (
    <section className="rounded-lg border bg-card text-xs">
      <header className="border-b p-4">
        <h2 className="text-sm font-semibold">Role assignment</h2>
        <p className="mt-1 text-muted-foreground">
          Assign registered roles to {name}. Saving revokes their sessions.
        </p>
      </header>
      <div className="p-4">
        <ToggleGroup
          aria-label="Assigned roles"
          multiple
          value={selected}
          onValueChange={(values) => setSelected(roles.filter((role) => values.includes(role)))}
          disabled={self}
          variant="outline"
        >
          {roles.map((role) => (
            <ToggleGroupItem key={role} value={role}>
              {role}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <footer className="border-t p-4">
        {self ? (
          <p className="text-muted-foreground">You cannot edit your own role assignments.</p>
        ) : (
          <ActionButton
            appearance="outline"
            action={{
              label: "Save roles",
              disabled: !(changed && selected.length),
              confirmation: {
                title: "Save roles",
                description: `Assign ${selected.join(", ")} to ${name} and revoke existing sessions?`,
                confirmLabel: "Confirm",
              },
              onAction: async () => {
                await onSave(selected);
              },
            }}
          />
        )}
      </footer>
    </section>
  );
}
