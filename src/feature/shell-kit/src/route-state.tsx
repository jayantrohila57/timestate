import type { MouseEvent } from "react";

import { AlertCircleIcon, FileQuestionIcon, InboxIcon, LockIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@timestate/packages-ui/components/button";
import { Spinner } from "@timestate/packages-ui/components/spinner";

export type RouteStateKind = "pending" | "error" | "notFound" | "forbidden" | "empty";
export type RouteStateMessages = Record<RouteStateKind, { title: string; description: string }> & {
  retry: string;
  home: string;
  back: string;
};

type Destination = { href: string; label?: string; onNavigate?: (href: string) => void };
export type RouteStateViewProps = {
  kind: RouteStateKind;
  copy: RouteStateMessages;
  locale?: string;
  direction?: "ltr" | "rtl";
  retry?: () => void | Promise<void>;
  action?: { label: string; pending?: boolean; onPress: () => void };
  home?: Destination;
  back?: Destination;
};

/** Only trusted error codes/statuses influence the presentation; never inspect raw messages. */
export function classifyRouteError(error: unknown): "error" | "notFound" | "forbidden" {
  if (error instanceof Error) {
    if ("code" in error && error.code === "FORBIDDEN") return "forbidden";
    if ("code" in error && error.code === "NOT_FOUND") return "notFound";
    if ("status" in error && error.status === 403) return "forbidden";
    if ("status" in error && error.status === 404) return "notFound";
  }
  if (typeof Response !== "undefined" && error instanceof Response) {
    if (error.status === 403) return "forbidden";
    if (error.status === 404) return "notFound";
  }
  return "error";
}

const stateIcons = {
  error: AlertCircleIcon,
  notFound: FileQuestionIcon,
  forbidden: LockIcon,
  empty: InboxIcon,
};

function navigate(event: MouseEvent<HTMLAnchorElement>, destination: Destination) {
  if (
    !destination.onNavigate ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  event.preventDefault();
  destination.onNavigate(destination.href);
}

function StateLink({ destination, label }: { destination: Destination; label: string }) {
  return (
    <Button
      variant="outline"
      render={<a href={destination.href} onClick={(event) => navigate(event, destination)} />}
    >
      {label}
    </Button>
  );
}

/** Layout-independent loading/recovery surface for nested route outlets. */
export function RouteStateView({
  kind,
  copy,
  locale,
  direction,
  retry,
  action,
  home,
  back,
}: RouteStateViewProps) {
  const [retrying, setRetrying] = useState(false);
  const pending = kind === "pending";
  const Icon = pending ? null : stateIcons[kind];
  const message = copy[kind];

  async function retryRoute() {
    if (!retry || retrying) return;
    setRetrying(true);
    try {
      await retry();
    } catch {
      // The route's boundary owns repeated errors; never reveal the thrown value.
    } finally {
      setRetrying(false);
    }
  }

  return (
    <section
      className="app-route-state"
      data-route-state={kind}
      lang={locale}
      dir={direction}
      role={pending || kind === "empty" ? "status" : "alert"}
      aria-busy={pending || retrying}
    >
      <div className="app-route-state-content">
        <div className="app-route-state-icon">
          {Icon ? <Icon aria-hidden="true" /> : <Spinner aria-hidden="true" />}
        </div>
        <div className="app-route-state-text">
          <h2>{message.title}</h2>
          <p>{message.description}</p>
        </div>
        {!pending && (retry || action || home || back) && (
          <div className="app-route-state-actions">
            {retry && kind === "error" && (
              <Button
                type="button"
                loading={retrying}
                disabled={retrying}
                onClick={() => void retryRoute()}
              >
                {copy.retry}
              </Button>
            )}
            {action && (
              <Button
                type="button"
                loading={action.pending ?? false}
                disabled={action.pending ?? false}
                onClick={action.onPress}
              >
                {action.label}
              </Button>
            )}
            {home && <StateLink destination={home} label={home.label ?? copy.home} />}
            {back && back.href !== home?.href && (
              <StateLink destination={back} label={back.label ?? copy.back} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
