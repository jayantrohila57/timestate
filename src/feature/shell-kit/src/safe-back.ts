"use client";

import { navigateAcrossApps } from "./document-navigation.js";

export type ShellBackNavigation = {
  fallbackHref: string;
  isTrustedHref: (href: string) => boolean;
  isSameAppHref: (href: string) => boolean;
  onLocalFallback: (href: string) => void;
};

type HistoryEntry = { index: number; key: string; url?: string | null };
type BrowserNavigation = {
  currentEntry?: HistoryEntry | null;
  entries: () => HistoryEntry[];
  traverseTo: (key: string) => { finished: Promise<unknown> };
};

function browserNavigation(): BrowserNavigation | undefined {
  return (window as Window & { navigation?: BrowserNavigation }).navigation;
}

export function navigateBackSafely(config: ShellBackNavigation) {
  const browser = browserNavigation();
  const current = browser?.currentEntry;
  const previous = current
    ? browser?.entries().find((entry) => entry.index === current.index - 1)
    : undefined;
  const href = previous?.url;
  if (href && href !== location.href && config.isTrustedHref(href)) {
    if (browser && previous && config.isSameAppHref(href)) {
      void browser.traverseTo(previous.key).finished.catch(() => fallback(config));
    } else {
      navigateAcrossApps(href, true);
    }
    return;
  }

  // Referrer is only used as an explicit, validated URL; never traverse unknown browser history.
  const referrer = document.referrer;
  if (referrer && referrer !== location.href && config.isTrustedHref(referrer)) {
    if (config.isSameAppHref(referrer)) config.onLocalFallback(referrer);
    else navigateAcrossApps(referrer, true);
    return;
  }
  fallback(config);
}

function fallback(config: ShellBackNavigation) {
  if (config.fallbackHref === location.href || !config.isTrustedHref(config.fallbackHref)) return;
  if (config.isSameAppHref(config.fallbackHref)) config.onLocalFallback(config.fallbackHref);
  else navigateAcrossApps(config.fallbackHref, true);
}
