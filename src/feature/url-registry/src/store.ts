import type {
  RouteBadge,
  RouteCountPlacement,
  RouteDefinition,
  RouteId,
} from "@timestate/packages-config/url-registry";

import { subscribeWithSelector } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

import { findRouteEntry, resolveRouteCount } from "@timestate/packages-config/url-registry";

export type RoutePresentationPatch = {
  labelKey?: string | undefined;
  titleKey?: string | undefined;
  descriptionKey?: string | undefined;
  count?: number | undefined;
  badge?: RouteBadge | null | undefined;
};
type Overrides = Readonly<Partial<Record<RouteId, Readonly<RoutePresentationPatch>>>>;

export type UrlPresentationActions = {
  setRoutePresentation: (id: RouteId, patch: RoutePresentationPatch) => boolean;
  setRouteCount: (id: RouteId, count: number | undefined) => boolean;
  setRouteBadge: (id: RouteId, badge: RouteBadge | null | undefined) => boolean;
  resetRoute: (id: RouteId) => boolean;
  reset: () => void;
};
export type UrlPresentationState = {
  readonly overrides: Overrides;
  readonly actions: UrlPresentationActions;
};

export type RoutePresentation = Readonly<{
  id: RouteId;
  route: Readonly<RouteDefinition>;
  labelKey: string;
  titleKey: string;
  descriptionKey?: string | undefined;
  count?: number | undefined;
  countLabelKey?: string | undefined;
  badge?: Readonly<RouteBadge> | undefined;
}>;

const emptyOverrides: Overrides = Object.freeze({});
const emptyPatch: Readonly<RoutePresentationPatch> = Object.freeze({});
const patchKeys = ["labelKey", "titleKey", "descriptionKey", "count", "badge"] as const;
const labelKeys = ["labelKey", "titleKey", "descriptionKey"] as const;
const tones = ["neutral", "info", "success", "warning", "danger"] as const;
const variants = ["subtle", "outline", "solid"] as const;
const placements = ["sidebar", "tab", "breadcrumb", "search"] as const;

function getRoute(id: RouteId): RouteDefinition | undefined {
  try {
    return findRouteEntry(id)?.route;
  } catch {
    return undefined;
  }
}
function validLabel(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
function validCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function validBadge(value: RouteBadge): boolean {
  return (
    validLabel(value.labelKey) &&
    tones.includes(value.tone) &&
    (value.variant === undefined || variants.includes(value.variant)) &&
    (value.placements === undefined ||
      (Array.isArray(value.placements) &&
        value.placements.every((placement) => placements.includes(placement))))
  );
}

function safeBadge(value: RouteBadge): RouteBadge {
  return Object.freeze({
    labelKey: value.labelKey,
    tone: value.tone,
    ...(value.variant !== undefined ? { variant: value.variant } : {}),
    ...(value.placements !== undefined ? { placements: Object.freeze([...value.placements]) } : {}),
  });
}
function badgeEquals(a: RouteBadge | null | undefined, b: RouteBadge | null | undefined): boolean {
  if (a === b) return true;
  if (!(a && b)) return false;
  return (
    a.labelKey === b.labelKey &&
    a.tone === b.tone &&
    a.variant === b.variant &&
    (a.placements === b.placements ||
      (!!a.placements &&
        !!b.placements &&
        a.placements.length === b.placements.length &&
        a.placements.every((placement, index) => placement === b.placements?.[index])))
  );
}

function mergeLabels(next: RoutePresentationPatch, patch: RoutePresentationPatch): boolean {
  for (const key of labelKeys) {
    if (!Object.hasOwn(patch, key)) continue;
    const value = patch[key];
    if (value === undefined) delete next[key];
    else if (validLabel(value)) next[key] = value;
    else return false;
  }
  return true;
}

function mergeCount(
  route: RouteDefinition,
  next: RoutePresentationPatch,
  patch: RoutePresentationPatch,
): boolean {
  if (!Object.hasOwn(patch, "count")) return true;
  if (!route.count) return false;
  if (patch.count === undefined) delete next.count;
  else if (validCount(patch.count)) next.count = patch.count;
  else return false;
  return true;
}

function mergeBadge(next: RoutePresentationPatch, patch: RoutePresentationPatch): boolean {
  if (!Object.hasOwn(patch, "badge")) return true;
  if (patch.badge === undefined) delete next.badge;
  else if (patch.badge === null) next.badge = null;
  else if (typeof patch.badge === "object" && validBadge(patch.badge))
    next.badge = safeBadge(patch.badge);
  else return false;
  return true;
}

function mergePatch(
  route: RouteDefinition,
  previous: Readonly<RoutePresentationPatch>,
  patch: RoutePresentationPatch,
): Readonly<RoutePresentationPatch> | undefined {
  if (
    !patch ||
    typeof patch !== "object" ||
    Object.keys(patch).some((key) => !patchKeys.some((allowed) => allowed === key))
  )
    return undefined;
  const next: RoutePresentationPatch = { ...previous };
  if (!(mergeLabels(next, patch) && mergeCount(route, next, patch) && mergeBadge(next, patch)))
    return undefined;
  if (
    labelKeys.every((key) => previous[key] === next[key]) &&
    previous.count === next.count &&
    badgeEquals(previous.badge, next.badge)
  )
    return previous;
  return Object.freeze(next);
}

/** Actor-scoped, ephemeral presentation data only; route definitions stay in config. */
export function createUrlPresentationStore() {
  return createStore<UrlPresentationState>()(
    subscribeWithSelector((set, get) => {
      const setRoutePresentation: UrlPresentationActions["setRoutePresentation"] = (id, patch) => {
        const route = getRoute(id);
        if (!route) return false;
        const previous = get().overrides[id] ?? emptyPatch;
        const next = mergePatch(route, previous, patch);
        if (!next) return false;
        if (next === previous) return true;
        const overrides = { ...get().overrides };
        if (Object.keys(next).length === 0) delete overrides[id];
        else overrides[id] = next;
        set({ overrides: Object.freeze(overrides) });
        return true;
      };
      const actions: UrlPresentationActions = {
        setRoutePresentation,
        setRouteCount: (id, count) => setRoutePresentation(id, { count }),
        setRouteBadge: (id, badge) => setRoutePresentation(id, { badge }),
        resetRoute: (id) => {
          if (!getRoute(id)) return false;
          if (!get().overrides[id]) return true;
          const overrides = { ...get().overrides };
          delete overrides[id];
          set({ overrides: Object.freeze(overrides) });
          return true;
        },
        reset: () => {
          if (Object.keys(get().overrides).length) set({ overrides: emptyOverrides });
        },
      };
      return { overrides: emptyOverrides, actions: Object.freeze(actions) };
    }),
  );
}

// Memoize by immutable per-route patch identity and placement; unchanged routes retain
// reference identity when another route is updated. Weak keys allow old scopes to be collected.
const selectorCache = new WeakMap<
  Readonly<RoutePresentationPatch>,
  Map<string, RoutePresentation>
>();

export function selectRoutePresentation(
  state: UrlPresentationState,
  id: RouteId,
  placement: RouteCountPlacement,
): RoutePresentation {
  const patch = state.overrides[id] ?? emptyPatch;
  const key = `${id}:${placement}`;
  let cache = selectorCache.get(patch);
  if (!cache) {
    cache = new Map();
    selectorCache.set(patch, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;
  const route = getRoute(id);
  if (!route) throw new Error(`Unknown route ID: ${id}`);
  const count = route.count
    ? resolveRouteCount(route, { [route.count.source]: patch.count }, placement)
    : undefined;
  const badge = patch.badge === undefined ? route.badge : (patch.badge ?? undefined);
  const visibleBadge =
    badge && (!badge.placements || badge.placements.includes(placement)) ? badge : undefined;
  const result: RoutePresentation = Object.freeze({
    id,
    route,
    labelKey: patch.labelKey ?? route.labelKey,
    titleKey: patch.titleKey ?? route.titleKey,
    descriptionKey: patch.descriptionKey ?? route.descriptionKey,
    ...(count !== undefined ? { count, countLabelKey: route.count?.labelKey } : {}),
    ...(visibleBadge ? { badge: visibleBadge } : {}),
  });
  cache.set(key, result);
  return result;
}
export function selectRoutePresentationList(
  state: UrlPresentationState,
  ids: readonly RouteId[],
  placement: RouteCountPlacement,
): readonly RoutePresentation[] {
  return ids.map((id) => selectRoutePresentation(state, id, placement));
}
