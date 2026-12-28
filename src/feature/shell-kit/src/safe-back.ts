"use client";

import { navigateAcrossApps } from "./document-navigation.js";

export type ShellBackNavigation = {
  fallbackHref: string;
  isTrustedHref: (href: string) => boolean;
  trustedHref: (href: string) => string | undefined;
  isSameAppHref: (href: string) => boolean;
  onLocalFallback: (href: string) => void;
};

type HistoryEntry = { index: number; key: string; url?: string | null; sameDocument?: boolean };
type BrowserNavigation = EventTarget & {
  currentEntry?: HistoryEntry | null;
  entries: () => HistoryEntry[];
  traverseTo: (key: string) => { finished: Promise<unknown> };
};

function browserNavigation(): BrowserNavigation | undefined {
  return typeof window === "undefined"
    ? undefined
    : (window as Window & { navigation?: BrowserNavigation }).navigation;
}

export function navigateBackSafely(config: ShellBackNavigation) {
  const browser = browserNavigation();
  const current = browser?.currentEntry;
  const previous = current
    ? browser?.entries().find((entry) => entry.index === current.index - 1)
    : undefined;
  const href = previous?.url ? config.trustedHref(previous.url) : undefined;
  if (href && href !== location.href) {
    if (
      browser &&
      previous &&
      href === previous.url &&
      new URL(href).origin === location.origin &&
      (config.isSameAppHref(href) || previous.sameDocument === false)
    ) {
      void browser.traverseTo(previous.key).finished.catch(() => fallback(config));
    } else {
      navigateAcrossApps(href, true);
    }
    return;
  }

  // Referrer is only used as an explicit, validated URL; never traverse unknown browser history.
  const referrer = config.trustedHref(document.referrer);
  if (referrer && referrer !== location.href) {
    if (config.isSameAppHref(referrer)) config.onLocalFallback(referrer);
    else navigateAcrossApps(referrer, true);
    return;
  }
  fallback(config);
}

function forwardEntry(config: ShellBackNavigation) {
  const browser = browserNavigation();
  const current = browser?.currentEntry;
  if (!(browser && current)) return undefined;
  const next = browser.entries().find((entry) => entry.index === current.index + 1);
  const href = next?.url ? config.trustedHref(next.url) : undefined;
  return next && href && href !== location.href && new URL(href).origin === location.origin
    ? { browser, next, href }
    : undefined;
}
export function canNavigateForward(config: ShellBackNavigation) {
  return Boolean(forwardEntry(config));
}
export function subscribeNavigation(listener: () => void) {
  const browser = browserNavigation();
  browser?.addEventListener("currententrychange", listener);
  window.addEventListener("popstate", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    browser?.removeEventListener("currententrychange", listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener("pageshow", listener);
  };
}
export function navigateForwardSafely(config: ShellBackNavigation) {
  const destination = forwardEntry(config);
  if (!destination) return;
  const { browser, next, href } = destination;
  if (href !== next.url || (!config.isSameAppHref(href) && next.sameDocument !== false)) {
    navigateAcrossApps(href);
    return;
  }
  void browser.traverseTo(next.key).finished.catch(() => undefined);
}

function fallback(config: ShellBackNavigation) {
  if (config.fallbackHref === location.href || !config.isTrustedHref(config.fallbackHref)) return;
  if (config.isSameAppHref(config.fallbackHref)) config.onLocalFallback(config.fallbackHref);
  else navigateAcrossApps(config.fallbackHref, true);
}
