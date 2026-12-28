import type { MouseEvent } from "react";

import { InboxIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@timestate/packages-ui/components/empty";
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

/** Small pen-plotter-inspired diagrams: monochrome geometry, no decorative gradients. */
function RouteStateIllustration({ kind }: { kind: "error" | "notFound" | "forbidden" | "empty" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 160 88"
      width="160"
      height="88"
      fill="none"
      className="max-w-full shrink-0 text-muted-foreground"
      data-slot="route-state-illustration"
    >
      <g stroke="currentColor" strokeWidth=".65" strokeLinecap="round" opacity=".27">
        <path d="M16 16h16M24 8v16m104-8h16m-8-8v16M16 72h16m-8-8v16m104-8h16m-8-8v16" />
        <path d="M40 8h80M40 80h80M8 32v24m144-24v24" strokeDasharray="1 4" />
        <path d="M80 4v8m0 64v8M4 44h8m136 0h8" />
      </g>
      <g stroke="currentColor" strokeWidth=".9" strokeLinecap="round" strokeLinejoin="round">
        {kind === "empty" && (
          <>
            <rect x="36" y="20" width="88" height="52" rx="3" />
            <path d="M36 30h88m-81-5h2m4 0h2m4 0h2" opacity=".45" />
            <path d="M60 41h18l6 6h16v15H60zM64 53h31" />
            <path
              d="M46 38h7m-7 6h7m-7 6h7M108 39h8m-8 5h8m-8 5h8"
              opacity=".35"
              strokeDasharray="2 2"
            />
            <path d="M72 14h16m-8-4v8M29 44h7m88 0h7" opacity=".5" />
          </>
        )}
        {kind === "error" && (
          <>
            <rect x="35" y="17" width="90" height="54" rx="3" />
            <path
              d="M35 28h90m-83-5h2m4 0h2m4 0h2M45 34h22m-22 4h15m-15 4h19M45 62h70"
              opacity=".45"
            />
            <path d="M85 35 71 57h28L85 35Z" />
            <path d="M85 42v7m0 4v.5" strokeWidth="1.2" />
            <path d="M106 37h9m-9 5h9m-9 5h6" opacity=".45" />
            <path d="M29 56h6m90-20h6M29 60h3m96-20h3" opacity=".55" />
          </>
        )}
        {kind === "notFound" && (
          <>
            <path d="M53 15h34l13 13v42H53V15Zm34 0v13h13" />
            <path d="M61 35h22m-22 5h14m-14 5h9" opacity=".45" />
            <path d="M26 61h16m-8-8v16m8-8h4" opacity=".5" />
            <path d="M46 61h9" strokeDasharray="1 3" />
            <circle cx="94" cy="50" r="12" className="fill-background" />
            <path d="m103 59 13 13m-2-2 4 4" strokeWidth="1.3" />
            <path d="M90 46a4 4 0 0 1 8 0c0 3-4 3-4 6m0 4v.5" />
            <path d="M121 24h12m-6-6v12" opacity=".45" />
          </>
        )}
        {kind === "forbidden" && (
          <>
            <path d="M39 70V20h82v50M35 70h90M45 20v50m70-50v50M45 26h70m-70 38h70" />
            <path d="M51 26v38m9-38v38m40-38v38m9-38v38" opacity=".4" />
            <path d="M64 44v-5a16 16 0 0 1 32 0v5m-27 0v-5a11 11 0 0 1 22 0v5" />
            <rect x="61" y="44" width="38" height="21" rx="2" className="fill-background" />
            <circle cx="80" cy="51" r="2.5" />
            <path d="M80 53.5v5M27 37h7m-7 6h7m92-6h7m-7 6h7" />
            <path d="M75 71h10" strokeWidth="1.2" />
          </>
        )}
      </g>
    </svg>
  );
}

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
  const illustrated = kind === "error" || kind === "notFound" || kind === "forbidden";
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
        {illustrated ? (
          <RouteStateIllustration kind={kind} />
        ) : (
          <div className="app-route-state-icon">
            {pending ? <Spinner aria-hidden="true" /> : <InboxIcon aria-hidden="true" />}
          </div>
        )}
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

/** Honest presentation-only empty page: no data query or implied count. */
export function ShellPageEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Empty className="app-page-empty min-h-0 gap-2 px-3 py-6 md:py-6">
      <EmptyMedia className="mb-1">
        <RouteStateIllustration kind="empty" />
      </EmptyMedia>
      <EmptyHeader className="gap-1">
        <EmptyTitle className="font-medium text-sm">{title}</EmptyTitle>
        <EmptyDescription className="mt-0 max-w-xs text-xs">{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
