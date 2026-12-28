import type { RouteCountPlacement, RouteId } from "@timestate/packages-config/url-registry";
import type { ReactNode } from "react";
import type { StoreApi } from "zustand/vanilla";
import type { UrlPresentationState } from "./store.js";

import { createContext, useContext, useState } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";

import {
  createUrlPresentationStore,
  selectRoutePresentation,
  selectRoutePresentationList,
} from "./store.js";

const Context = createContext<StoreApi<UrlPresentationState> | null>(null);

function ScopedProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createUrlPresentationStore);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

/** Changing actorKey unmounts the old ephemeral store, including all dynamic labels/counts. */
export function UrlPresentationProvider({
  actorKey,
  children,
}: {
  actorKey: string;
  children: ReactNode;
}) {
  return <ScopedProvider key={actorKey}>{children}</ScopedProvider>;
}

function usePresentationStore() {
  const store = useContext(Context);
  if (!store) throw new Error("UrlPresentationProvider is required.");
  return store;
}

export function useRoutePresentation(id: RouteId, placement: RouteCountPlacement) {
  return useStore(usePresentationStore(), (state) => selectRoutePresentation(state, id, placement));
}

export function useRoutePresentationList(ids: readonly RouteId[], placement: RouteCountPlacement) {
  return useStore(
    usePresentationStore(),
    useShallow((state) => selectRoutePresentationList(state, ids, placement)),
  );
}

export function useUrlPresentationActions() {
  return useStore(usePresentationStore(), (state) => state.actions);
}
