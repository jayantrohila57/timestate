export function AccountSummary({
  title,
  signedInAs,
  roles,
  rolesLabel,
}: {
  title: string;
  signedInAs: string;
  roles: readonly string[];
  rolesLabel: string;
}) {
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p>{signedInAs}</p>
      <p className="text-sm">
        {rolesLabel}: {roles.join(", ")}
      </p>
    </section>
  );
}
