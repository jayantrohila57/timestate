import type { ReactNode } from "react";
import type { ActionConfirmation, ActionToast } from "./action.types.js";

export type UiActionId = `ui.${string}.${string}`;
export type UiActionContext = Readonly<{
  actorKey: string;
  routeKey: string;
  contextKey?: string;
  permissions: readonly string[];
}>;
export type UiActionScope = "global" | "route" | "context";
export type UiAvailability = { enabled: true } | { enabled: false; reason: string };
export type UiAction = Readonly<{
  id: UiActionId;
  label: string;
  description?: string;
  icon?: ReactNode;
  keywords?: readonly string[];
  scope: UiActionScope;
  exposure: "searchable" | "ui-only";
  permission?: string;
  visible?: (ctx: UiActionContext) => boolean;
  canRun?: (ctx: UiActionContext) => UiAvailability;
  run: (ctx: UiActionContext) => void | Promise<void>;
  confirmation?: ActionConfirmation;
  destructive?: boolean;
  toast?: ActionToast;
  onError?: (error: unknown) => void;
}>;
type Entry = { action: UiAction; context: UiActionContext };
export type UiActionView = {
  action: UiAction;
  enabled: boolean;
  reason?: string;
  pending: boolean;
};
export type UiActionResult =
  | { status: "completed" | "blocked" | "failed" }
  | { status: "confirmation"; token: symbol; details: ActionConfirmation; destructive: boolean };
type Challenge = { token: symbol; entry: Entry; context: UiActionContext };

function sameScope(entry: Entry, ctx: UiActionContext) {
  if (entry.context.actorKey !== ctx.actorKey) return false;
  if (entry.action.scope === "global") return true;
  if (entry.context.routeKey !== ctx.routeKey) return false;
  return entry.action.scope === "route" || entry.context.contextKey === ctx.contextKey;
}
const defaultAvailable: UiAvailability = { enabled: true };

export function createUiActionRegistry(initial: UiActionContext) {
  const entries = new Map<UiActionId, Entry>();
  const listeners = new Set<() => void>();
  const pending = new Set<UiActionId>();
  let context = initial;
  let revision = 0;
  let challenge: Challenge | undefined;
  function emit() {
    revision++;
    for (const listener of listeners) listener();
  }
  function accessible(entry: Entry) {
    return (
      sameScope(entry, context) &&
      (!entry.action.permission || context.permissions.includes(entry.action.permission)) &&
      (entry.action.visible?.(context) ?? true)
    );
  }
  function view(entry: Entry): UiActionView {
    const availability = entry.action.canRun?.(context) ?? defaultAvailable;
    const running = pending.has(entry.action.id);
    return {
      action: entry.action,
      enabled: availability.enabled && !running,
      ...(!availability.enabled ? { reason: availability.reason } : {}),
      pending: running,
    };
  }
  function allowed(entry: Entry) {
    return entries.get(entry.action.id) === entry && accessible(entry) && view(entry).enabled;
  }
  async function execute(entry: Entry): Promise<UiActionResult> {
    if (!allowed(entry)) return { status: "blocked" };
    const ctx = context;
    pending.add(entry.action.id);
    emit();
    try {
      const promise = Promise.resolve().then(() => {
        // Revalidate immediately before dispatch; cancellation cannot undo a started RPC.
        if (
          context !== ctx ||
          entries.get(entry.action.id) !== entry ||
          !accessible(entry) ||
          !(entry.action.canRun?.(context) ?? defaultAvailable).enabled
        )
          throw new Error("Action context changed");
        return entry.action.run(ctx);
      });
      try {
        entry.action.toast?.track(promise, entry.action.toast.messages);
      } catch {
        /* feedback is optional */
      }
      await promise;
      return { status: "completed" };
    } catch (error) {
      try {
        entry.action.onError?.(error);
      } catch {
        /* observer is optional */
      }
      return { status: "failed" };
    } finally {
      pending.delete(entry.action.id);
      emit();
    }
  }
  return {
    getSnapshot: () => revision,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setContext(next: UiActionContext) {
      if (
        context.actorKey === next.actorKey &&
        context.routeKey === next.routeKey &&
        context.contextKey === next.contextKey &&
        context.permissions.length === next.permissions.length &&
        context.permissions.every((permission) => next.permissions.includes(permission))
      )
        return;
      context = next;
      challenge = undefined;
      for (const [id, entry] of entries) if (!sameScope(entry, next)) entries.delete(id);
      emit();
    },
    register(action: UiAction) {
      if (!/^ui\.[a-z][a-z0-9-]*\.[a-z][a-z0-9.-]*$/.test(action.id))
        throw new Error("Invalid UI action ID");
      if (entries.has(action.id)) throw new Error(`Duplicate UI action: ${action.id}`);
      if (action.destructive && !action.confirmation)
        throw new Error("Destructive action requires confirmation");
      if (action.destructive && action.exposure === "searchable")
        throw new Error("Destructive action must be UI-only");
      if (action.scope === "context" && !context.contextKey)
        throw new Error("Context action requires a context key");
      const entry = { action, context };
      entries.set(action.id, entry);
      emit();
      return () => {
        if (entries.get(action.id) === entry) {
          entries.delete(action.id);
          if (challenge?.entry === entry) challenge = undefined;
          emit();
        }
      };
    },
    get(id: UiActionId) {
      const entry = entries.get(id);
      return entry && accessible(entry) ? view(entry) : undefined;
    },
    list(exposure?: UiAction["exposure"]) {
      return [...entries.values()]
        .filter((entry) => accessible(entry) && (!exposure || entry.action.exposure === exposure))
        .map(view);
    },
    async request(id: UiActionId): Promise<UiActionResult> {
      const entry = entries.get(id);
      if (!(entry && allowed(entry))) return { status: "blocked" };
      challenge = undefined;
      if (entry.action.confirmation) {
        const token = Symbol(id);
        challenge = { token, entry, context };
        return {
          status: "confirmation",
          token,
          details: entry.action.confirmation,
          destructive: Boolean(entry.action.destructive),
        };
      }
      return execute(entry);
    },
    async confirm(token: symbol): Promise<UiActionResult> {
      const current = challenge;
      if (!current || token !== current.token || current.context !== context)
        return { status: "blocked" };
      challenge = undefined;
      return execute(current.entry);
    },
    cancel(token: symbol) {
      if (challenge?.token === token) challenge = undefined;
    },
  };
}
export type UiActionRegistry = ReturnType<typeof createUiActionRegistry>;

export type UiNavigationCommand = {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  keywords?: readonly string[];
  run: () => void | Promise<void>;
};
export function matchesCommand(query: string, label: string, keywords: readonly string[] = []) {
  const normalize = (value: string) => value.normalize("NFKD").toLocaleLowerCase();
  const text = normalize([label, ...keywords].join(" "));
  return normalize(query)
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
