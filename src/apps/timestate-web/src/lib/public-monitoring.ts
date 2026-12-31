import type { AppRouter } from "@/router";

import { type BeforeSendEvent, inject } from "@vercel/analytics";
import { type BeforeSendMiddleware, injectSpeedInsights } from "@vercel/speed-insights";

const productionOrigin = "https://timestate.in";
export const monitoringConsentKey = "timestate.public-monitoring-consent.v1";
let withdrawnThisDocument = false;
const publicPath = /^\/(?:en-IN|en-US|hi-IN|ur-IN)(?:\/privacy)?\/?$/u;

/** Never accept arbitrary URLs, auth pages, private paths, tokens or search parameters. */
export function allowedMonitoringUrl(value: string, origin = productionOrigin) {
  try {
    const url = new URL(value, origin);
    return url.origin === productionOrigin &&
      origin === productionOrigin &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      publicPath.test(url.pathname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}
/** The generic SDKs do not read Vercel's build configuration automatically. Accept only
 * known same-origin intake paths, never arbitrary hosts, query strings or options. */
export function monitoringIntakeConfig(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const input = JSON.parse(raw) as Record<string, unknown>;
    const analytics = input["analytics"] as Record<string, unknown> | undefined;
    const speedInsights = input["speedInsights"] as Record<string, unknown> | undefined;
    const safePath = (value: unknown, suffix: string) => {
      if (typeof value !== "string") return undefined;
      // Vercel's generated configuration uses a root-relative path without its leading slash.
      const normalized = value.startsWith("/") ? value : `/${value}`;
      return /^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\/[a-z.]+$/u.test(normalized) &&
        normalized.endsWith(`/${suffix}`)
        ? normalized
        : undefined;
    };
    const safe = {
      analytics: {
        scriptSrc: safePath(analytics?.["scriptSrc"], "script.js"),
        viewEndpoint: safePath(analytics?.["viewEndpoint"], "view"),
        eventEndpoint: safePath(analytics?.["eventEndpoint"], "event"),
      },
      speedInsights: {
        scriptSrc: safePath(speedInsights?.["scriptSrc"], "script.js"),
        endpoint: safePath(speedInsights?.["endpoint"], "vitals"),
      },
    };
    return JSON.stringify(safe);
  } catch {
    return undefined;
  }
}

export function monitoringConsent() {
  if (withdrawnThisDocument) return false;
  try {
    return localStorage.getItem(monitoringConsentKey) === "yes";
  } catch {
    return false;
  }
}
export function setMonitoringConsent(enabled: boolean) {
  if (!enabled) withdrawnThisDocument = true;
  try {
    localStorage.setItem(monitoringConsentKey, enabled ? "yes" : "no");
    return true;
  } catch {
    return false;
  }
}

export function createMonitoringFilter(
  initialUrl: string,
  currentUrl: () => string,
  consent: () => boolean,
) {
  let stopped = false;
  const initial = allowedMonitoringUrl(initialUrl);
  const canSend = (eventUrl: string) =>
    !stopped &&
    Boolean(
      initial &&
        consent() &&
        allowedMonitoringUrl(currentUrl()) === initial &&
        allowedMonitoringUrl(eventUrl) === initial,
    );
  const analytics = (event: BeforeSendEvent): BeforeSendEvent | null =>
    event.type === "pageview" && canSend(event.url)
      ? { type: "pageview", url: initial ?? "" }
      : null;
  const speed: BeforeSendMiddleware = (event) =>
    event.type === "vital" && canSend(event.url)
      ? { type: "vital", url: initial ?? "", route: new URL(initial ?? productionOrigin).pathname }
      : null;
  return {
    analytics,
    speed,
    stop: () => {
      stopped = true;
    },
  };
}

/** Load only on a clean public document view; permanently stop collecting on SPA navigation.
 * SDK observers can outlive React components, so never re-enable within that document. */
export function wirePublicMonitoring(router: AppRouter) {
  if (!import.meta.env.PROD || window.location.origin !== productionOrigin) return;
  if (!monitoringConsent()) return;
  const startingUrl = window.location.href;
  const cleanStart = allowedMonitoringUrl(startingUrl) || startingUrl === `${productionOrigin}/`;
  if (!cleanStart) return;
  let started = false;
  let blocked = false;
  let filter: ReturnType<typeof createMonitoringFilter> | undefined;
  router.subscribe("onBeforeNavigate", ({ toLocation }) => {
    const next = allowedMonitoringUrl(toLocation.href);
    if (started || (!next && toLocation.href !== "/")) {
      blocked = true;
      filter?.stop();
    }
  });
  router.subscribe("onResolved", () => {
    if (started || blocked || !monitoringConsent()) return;
    const initial = allowedMonitoringUrl(window.location.href);
    if (!initial) return;
    started = true;
    filter = createMonitoringFilter(initial, () => window.location.href, monitoringConsent);
    const config = monitoringIntakeConfig(
      import.meta.env["VITE_VERCEL_OBSERVABILITY_CLIENT_CONFIG"],
    );
    inject({ mode: "production", debug: false, beforeSend: filter.analytics }, config);
    injectSpeedInsights(
      {
        debug: false,
        softNavs: false,
        route: new URL(initial).pathname,
        beforeSend: filter.speed,
      },
      config,
    );
  });
}
