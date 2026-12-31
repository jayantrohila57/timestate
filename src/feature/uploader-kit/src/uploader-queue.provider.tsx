"use client";

import type { UploaderAdapter, UploaderFeedback, UploaderLimits } from "./uploader-queue.types.js";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useStore } from "zustand";

import { useUploaderKit } from "./uploader.provider.js";
import {
  createUploaderQueue,
  defaultUploaderLimits,
  hasBrowserTransfer,
  isLocaleSwitchUnsafe,
  type UploaderQueueController,
} from "./uploader-queue.controller.js";

const QueueContext = createContext<UploaderQueueController | null>(null);

/** Mount in the authenticated application shell; use an identity-scoped key if the actor changes. */
export function UploaderQueueProvider({
  adapter,
  limits,
  recoveryScope,
  onFeedback,
  children,
}: {
  adapter: UploaderAdapter;
  limits?: UploaderLimits;
  /** Stable host account identity for browser-local summary acknowledgements. */
  recoveryScope?: string;
  onFeedback?: (event: UploaderFeedback) => void;
  children: ReactNode;
}) {
  const feedbackRef = useRef(onFeedback);
  feedbackRef.current = onFeedback;
  const [controller] = useState(() =>
    createUploaderQueue(adapter, limits ?? defaultUploaderLimits, recoveryScope, (event) =>
      feedbackRef.current?.(event),
    ),
  );
  const { recoverMinimized } = useUploaderKit();
  const recovered = useRef(false);
  useEffect(() => {
    const disconnect = controller.connect();
    const handler = (event: BeforeUnloadEvent) => {
      if (!hasBrowserTransfer(controller.store.getState())) return;
      event.preventDefault();
      event.returnValue = "";
    };
    let listening = false;
    const sync = () => {
      const state = controller.store.getState();
      if (!recovered.current && state.loaded && state.connected) {
        recovered.current = true;
        // The controller's hydration decision excludes explicitly acknowledged summaries.
        if (state.conversationBatchId) recoverMinimized();
      }
      const needed = hasBrowserTransfer(state);
      if (needed && !listening) window.addEventListener("beforeunload", handler);
      else if (!needed && listening) window.removeEventListener("beforeunload", handler);
      listening = needed;
    };
    const unsubscribe = controller.store.subscribe(sync);
    sync();
    return () => {
      unsubscribe();
      window.removeEventListener("beforeunload", handler);
      disconnect();
    };
  }, [controller, recoverMinimized]);
  return <QueueContext.Provider value={controller}>{children}</QueueContext.Provider>;
}

export function useUploaderQueue() {
  const controller = useContext(QueueContext);
  if (!controller) throw new Error("UploaderQueueProvider is required.");
  const state = useStore(controller.store);
  return { ...controller, ...state };
}

/** Locale switching must not discard local files or interrupt a live queue. */
export function useUploaderLocaleBlocked() {
  const controller = useContext(QueueContext);
  return useSyncExternalStore(
    controller?.store.subscribe ?? (() => () => undefined),
    () => (controller ? isLocaleSwitchUnsafe(controller.store.getState()) : false),
    () => false,
  );
}
