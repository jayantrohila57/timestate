"use client";

import type { ThemeMode } from "@timestate/feature-action-kit";

import { useSyncExternalStore } from "react";

const preferenceKey = "timestate.theme";
const legacyKey = "timestate.workspace.theme";
const cookieLifetimeSeconds = 60 * 60 * 24 * 365;
const refreshIntervalMs = 1000;
const subscribers = new Set<() => void>();

let theme: ThemeMode = "light";
let initialized = false;
let media: MediaQueryList | undefined;

function parseMode(value: string | undefined | null): ThemeMode | undefined {
  return value === "light" || value === "dark" || value === "system" ? value : undefined;
}

function readCookie(): { present: boolean; mode: ThemeMode | undefined } {
  try {
    const match = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${preferenceKey}=`));
    return {
      present: match !== undefined,
      mode: parseMode(match?.slice(preferenceKey.length + 1)),
    };
  } catch {
    return { present: false, mode: undefined };
  }
}

function readLegacyPreference(): ThemeMode | undefined {
  try {
    return (
      parseMode(localStorage.getItem(preferenceKey)) ?? parseMode(localStorage.getItem(legacyKey))
    );
  } catch {
    return undefined;
  }
}

function persistCookie(mode: ThemeMode) {
  try {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${preferenceKey}=${mode}; Path=/; Max-Age=${cookieLifetimeSeconds}; SameSite=Lax${secure}`;
  } catch {
    // An unavailable cookie store never prevents in-memory theme selection.
  }
}

function applyRootTheme() {
  document.documentElement.classList.toggle(
    "dark",
    theme === "dark" || (theme === "system" && media?.matches === true),
  );
}

function updateTheme(mode: ThemeMode) {
  const changed = theme !== mode;
  theme = mode;
  applyRootTheme();
  if (changed) {
    for (const subscriber of subscribers) subscriber();
  }
}

function syncFromCookie() {
  const { mode } = readCookie();
  if (mode !== undefined) updateTheme(mode);
}

function syncWhenVisible() {
  if (document.visibilityState === "visible") syncFromCookie();
}

/** Called once in each browser entry before constructing the router or rendering any UI. */
export function initializeShellTheme() {
  if (initialized || typeof window === "undefined" || typeof document === "undefined") return;
  initialized = true;
  media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : undefined;
  const stored = readCookie();
  let initialMode = stored.mode;
  if (!stored.present) {
    const legacy = readLegacyPreference();
    // A preference from another app may have arrived since the first read.
    const latest = readCookie();
    initialMode = latest.mode;
    if (!latest.present && legacy !== undefined) {
      persistCookie(legacy);
      initialMode = legacy;
    }
  }
  updateTheme(initialMode ?? "light");
  media?.addEventListener("change", applyRootTheme);
  window.addEventListener("focus", syncFromCookie);
  window.addEventListener("pageshow", syncFromCookie);
  document.addEventListener("visibilitychange", syncWhenVisible);
  window.setInterval(syncWhenVisible, refreshIntervalMs);
}

function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => {
    subscribers.delete(listener);
  };
}

function getSnapshot() {
  return theme;
}

function setTheme(mode: ThemeMode) {
  if (!parseMode(mode)) return;
  persistCookie(mode);
  updateTheme(mode);
}

export function useShellTheme() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { theme: current, setTheme };
}
