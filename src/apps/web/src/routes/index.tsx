import { createFileRoute } from "@tanstack/react-router";
import { env } from "@/env";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <div className="mx-auto max-w-lg space-y-3">
      <h1 className="text-3xl font-semibold tracking-tight">Timestate</h1>
      <p className="text-neutral-600">Vite SPA with file-based TanStack Router.</p>
      <p className="text-sm text-neutral-500">
        API origin (validated):{" "}
        <code className="rounded bg-neutral-100 px-1">{env.VITE_API_ORIGIN}</code>
      </p>
    </div>
  );
}
