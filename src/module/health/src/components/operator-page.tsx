import type { useApiHealth } from "../queries/use-api-health.js";

import { Badge } from "@timestate/packages-ui/components/badge";
import { Button } from "@timestate/packages-ui/components/button";
import { Spinner } from "@timestate/packages-ui/components/spinner";

export function OperatorHealth({ health }: { health: ReturnType<typeof useApiHealth> }) {
  return (
    <section className="rounded-lg border bg-card text-xs">
      <header className="flex items-center justify-between border-b p-4">
        <div>
          <h2 className="text-sm font-semibold">System health</h2>
          <p className="mt-1 text-muted-foreground">Live dependency checks from the API.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void health.refresh()}
          loading={health.database.isFetching || health.storage.isFetching || health.ai.isFetching}
        >
          Refresh
        </Button>
      </header>
      <div className="divide-y px-4">
        {[
          { name: "Database", query: health.database },
          { name: "Object storage", query: health.storage },
          { name: "AI service", query: health.ai },
        ].map(({ name, query }) => (
          <div key={name} className="flex min-h-14 items-center justify-between">
            <span>{name}</span>
            {query.isPending ? (
              <Spinner />
            ) : (
              <Badge variant={query.data?.ok ? "success" : "error"}>
                {query.data?.ok ? "Available" : "Unavailable"}
              </Badge>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
