"use client";

import type { UploaderAdapter, UploaderLimits } from "./uploader-queue.types.js";

import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { useStore } from "zustand";

import { useUploaderKit } from "./uploader.provider.js";
import {
  createUploaderQueue,
  defaultUploaderLimits,
  hasBrowserTransfer,
  type UploaderQueueController,
} from "./uploader-queue.controller.js";

const QueueContext = createContext<UploaderQueueController | null>(null);

/** Mount in the authenticated application shell; use an identity-scoped key if the actor changes. */
export function UploaderQueueProvider({
  adapter,
  limits,
  recoveryScope,
  children,
}: {
  adapter: UploaderAdapter;
  limits?: UploaderLimits;
  /** Stable host account identity for browser-local summary acknowledgements. */
  recoveryScope?: string;
  children: ReactNode;
}) {
  const [controller] = useState(() =>
    createUploaderQueue(adapter, limits ?? defaultUploaderLimits, recoveryScope),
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
