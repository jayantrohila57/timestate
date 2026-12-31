"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  createUiActionRegistry,
  type UiAction,
  type UiActionContext,
  type UiActionRegistry,
} from "./ui-action-registry.js";

const RegistryContext = createContext<UiActionRegistry | null>(null);

export function UiActionProvider({
  context,
  children,
}: {
  context: UiActionContext;
  children: ReactNode;
}) {
  const registry = useMemo(() => createUiActionRegistry(context), [context.actorKey]);
  useLayoutEffect(() => {
    registry.setContext(context);
  }, [registry, context]);
  return <RegistryContext.Provider value={registry}>{children}</RegistryContext.Provider>;
}

export function useUiActionRegistry() {
  const registry = useContext(RegistryContext);
  if (!registry) throw new Error("UI Action Provider is missing");
  useSyncExternalStore(registry.subscribe, registry.getSnapshot, registry.getSnapshot);
  return registry;
}

/** Consumers should memoize descriptors and supply a scope key that changes with selection/dialog. */
export function useRegisterUiAction(action: UiAction, scopeKey?: string) {
  const registry = useContext(RegistryContext);
  if (!registry) throw new Error("UI Action Provider is missing");
  useEffect(() => registry.register(action), [registry, action, scopeKey]);
}

/** Visible controls and palette share a descriptor. An optional fallback keeps public or standalone shells usable. */
export function useUiActionBindings(actions: readonly UiAction[]) {
  const registry = useContext(RegistryContext);
  useEffect(() => {
    if (!registry) return;
    const cleanup = actions.map((action) => registry.register(action));
    return () =>
      cleanup.reverse().forEach((remove) => {
        remove();
      });
  }, [registry, actions]);
  return async (id: UiAction["id"], confirmed = false) => {
    const action = actions.find((item) => item.id === id);
    if (!action) throw new Error("Action unavailable");
    if (!registry)
      return action.run({ actorKey: "standalone", routeKey: "standalone", permissions: [] });
    const result = await registry.request(id);
    if (result.status === "confirmation" && confirmed) {
      const settled = await registry.confirm(result.token);
      if (settled.status !== "completed") throw new Error("Action unavailable");
      return;
    }
    if (result.status === "confirmation") registry.cancel(result.token);
    if (result.status !== "completed") throw new Error("Action unavailable");
  };
}
export function useUiActionBinding(action: UiAction) {
  const invoke = useUiActionBindings([action]);
  return (confirmed = false) => invoke(action.id, confirmed);
}
