import type { ReactNode } from "react";
import type { StoreApi } from "zustand/vanilla";
import type { ExplorerDisclosurePreferences, ExplorerState } from "./explorer.store.js";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "zustand";

import { createExplorerStore } from "./explorer.store.js";

const Context = createContext<StoreApi<ExplorerState> | null>(null);

type ExplorerProviderProps = {
  actorKey: string;
  folderId?: string | undefined;
  disclosures?: ExplorerDisclosurePreferences | undefined;
  onDisclosuresChange?: ((preferences: ExplorerDisclosurePreferences) => void) | undefined;
  children: ReactNode;
};

function ScopedProvider({
  folderId,
  disclosures,
  onDisclosuresChange,
  children,
}: ExplorerProviderProps) {
  const [store] = useState(() => createExplorerStore(folderId, disclosures));
  const synchronizing = useRef(false);
  const callback = useRef(onDisclosuresChange);
  useLayoutEffect(() => {
    callback.current = onDisclosuresChange;
  }, [onDisclosuresChange]);
  useLayoutEffect(
    () =>
      store.subscribe((next, previous) => {
        if (synchronizing.current || !callback.current) return;
        if (
          next.rootExpanded === previous.rootExpanded &&
          next.asideCollapsed === previous.asideCollapsed &&
          next.opened === previous.opened &&
          next.collapsed === previous.collapsed &&
          next.sidebarGroups === previous.sidebarGroups
        )
          return;
        callback.current({
          rootExpanded: next.rootExpanded,
          asideCollapsed: next.asideCollapsed,
          opened: [...next.opened],
          closedAt: next.collapsed.selected,
          closedAncestors: [...next.collapsed.ids],
          sidebarGroups: { ...next.sidebarGroups },
        });
      }),
    [store],
  );
  useLayoutEffect(() => {
    synchronizing.current = true;
    try {
      store.getState().actions.syncFolder(folderId);
      if (disclosures) {
        const state = store.getState();
        const next = createExplorerStore(folderId, disclosures).getState();
        if (
          state.rootExpanded !== next.rootExpanded ||
          state.asideCollapsed !== next.asideCollapsed ||
          JSON.stringify([...state.opened]) !== JSON.stringify([...next.opened]) ||
          JSON.stringify([...state.collapsed.ids]) !== JSON.stringify([...next.collapsed.ids]) ||
          JSON.stringify(state.sidebarGroups) !== JSON.stringify(next.sidebarGroups)
        ) {
          store.setState({
            rootExpanded: next.rootExpanded,
            asideCollapsed: next.asideCollapsed,
            opened: next.opened,
            collapsed: next.collapsed,
            sidebarGroups: next.sidebarGroups,
          });
        }
      }
    } finally {
      synchronizing.current = false;
    }
  }, [store, folderId, disclosures]);
  useEffect(() => () => store.getState().actions.cancelAddress(), [store]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}

export function ExplorerProvider(props: ExplorerProviderProps) {
  return <ScopedProvider key={props.actorKey} {...props} />;
}

export function useExplorerStore<T>(selector: (state: ExplorerState) => T): T {
  const store = useContext(Context);
  if (!store) throw new Error("ExplorerProvider is required.");
  return useStore(store, selector);
}
