export function ConsoleAccount({ id, roles }: { id: string; roles: readonly string[] }) {
  return (
    <span title={id} className="max-w-32 truncate text-xs text-muted-foreground">
      {roles.join(", ")}
    </span>
  );
}
