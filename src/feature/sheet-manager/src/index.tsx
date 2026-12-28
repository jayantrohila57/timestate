import type { ReactNode } from "react";
import type { StoreApi } from "zustand/vanilla";

import { createContext, Suspense, useContext, useMemo, useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPopup,
  SheetTitle,
} from "@timestate/packages-ui/components/sheet";
import { Spinner } from "@timestate/packages-ui/components/spinner";

type SheetId<R extends object> = Extract<keyof R, string>;
export type RegisteredSheet<R extends object> = {
  [K in SheetId<R>]: { id: K; payload: R[K]; token: number };
}[SheetId<R>];
export type SheetManagerState<R extends object> = {
  active: RegisteredSheet<R> | null;
  busy: boolean;
  closing: boolean;
  open: <K extends SheetId<R>>(id: K, payload: R[K]) => boolean;
  close: (token: number) => boolean;
  finishClose: (token: number) => void;
  setBusy: (token: number, busy: boolean) => void;
};
export type SheetControls = { onRequestClose: () => void; onBusyChange: (busy: boolean) => void };

function createSheetStore<R extends object>() {
  let sequence = 0;
  let returnFocus: HTMLElement | null = null;
  return createStore<SheetManagerState<R>>()((set, get) => ({
    active: null,
    busy: false,
    closing: false,
    open(id, payload) {
      if (get().active) return false;
      returnFocus =
        typeof document !== "undefined" && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      set({
        active: { id, payload, token: ++sequence } as RegisteredSheet<R>,
        busy: false,
        closing: false,
      });
      return true;
    },
    close(token) {
      if (get().active?.token !== token || get().busy || get().closing) return false;
      set({ closing: true });
      return true;
    },
    finishClose(token) {
      if (get().active?.token !== token || !get().closing) return;
      const trigger = returnFocus;
      returnFocus = null;
      set({ active: null, busy: false, closing: false });
      if (trigger && typeof requestAnimationFrame !== "undefined") {
        requestAnimationFrame(() => {
          if (!get().active && trigger.isConnected) trigger.focus({ preventScroll: true });
        });
      }
    },
    setBusy(token, busy) {
      const state = get();
      if (state.active?.token === token && state.busy !== busy) set({ busy });
    },
  }));
}

/** One scoped store and host per owning layout. Consumers register typed payloads and lazy renderers. */
export function createSheetManager<R extends object>() {
  const Context = createContext<StoreApi<SheetManagerState<R>> | null>(null);

  function Provider({ children }: { children: ReactNode }) {
    const [store] = useState(createSheetStore<R>);
    return <Context.Provider value={store}>{children}</Context.Provider>;
  }

  function useManagerStore() {
    const store = useContext(Context);
    if (!store) throw new Error("SheetManager.Provider is required.");
    return store;
  }

  function useManager<T>(selector: (state: SheetManagerState<R>) => T): T {
    return useStore(useManagerStore(), selector);
  }

  function Host({
    render,
    loadingTitle,
    loadingDescription,
    closeLabel,
    direction = "ltr",
    popupClassName,
  }: {
    render: (entry: RegisteredSheet<R>, controls: SheetControls) => ReactNode;
    loadingTitle: string;
    loadingDescription: string;
    closeLabel: string;
    direction?: "ltr" | "rtl";
    popupClassName?: string;
  }) {
    const store = useManagerStore();
    const entry = useStore(store, (state) => state.active);
    const closing = useStore(store, (state) => state.closing);
    const token = entry?.token;
    const controls = useMemo<SheetControls>(
      () => ({
        onRequestClose: () => {
          if (token !== undefined) store.getState().close(token);
        },
        onBusyChange: (busy) => {
          if (token !== undefined) store.getState().setBusy(token, busy);
        },
      }),
      [store, token],
    );
    return (
      <Sheet
        open={Boolean(entry) && !closing}
        onOpenChange={(open) => {
          if (!open) controls.onRequestClose();
        }}
        onOpenChangeComplete={(open) => {
          if (!open && token !== undefined) store.getState().finishClose(token);
        }}
      >
        <SheetPopup
          side="right"
          variant="inset"
          motion="gentle"
          dir={direction}
          portalProps={{ dir: "ltr", keepMounted: true }}
          closeProps={{ "aria-label": closeLabel }}
          className={popupClassName}
        >
          {entry && (
            <Suspense
              fallback={
                <>
                  <SheetHeader>
                    <SheetTitle>{loadingTitle}</SheetTitle>
                    <SheetDescription>{loadingDescription}</SheetDescription>
                  </SheetHeader>
                  <div
                    className="grid min-h-32 place-items-center"
                    role="status"
                    aria-label={loadingTitle}
                  >
                    <Spinner />
                  </div>
                </>
              }
            >
              {render(entry, controls)}
            </Suspense>
          )}
        </SheetPopup>
      </Sheet>
    );
  }

  return { Provider, useManager, Host };
}
