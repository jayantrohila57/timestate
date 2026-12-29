import {
  createContext,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

export type BrowserAppearance = {
  density: "compact" | "comfortable";
  sidebarOpen: boolean;
  zoom: 90 | 100 | 110 | 125;
};
export const defaultBrowserAppearance: BrowserAppearance = {
  density: "compact",
  sidebarOpen: true,
  zoom: 100,
};
const zoomValues = [90, 100, 110, 125];
export const appearanceKey = (actorId: string) =>
  `timestate.appearance.v1:${encodeURIComponent(actorId)}`;

export function normalizeBrowserAppearance(value: unknown): BrowserAppearance {
  if (!value || typeof value !== "object") return { ...defaultBrowserAppearance };
  const row = value as Partial<BrowserAppearance>;
  return {
    density: row.density === "comfortable" ? "comfortable" : "compact",
    sidebarOpen: typeof row.sidebarOpen === "boolean" ? row.sidebarOpen : true,
    zoom: typeof row.zoom === "number" && zoomValues.includes(row.zoom) ? row.zoom : 100,
  };
}
function parse(raw: string | null): BrowserAppearance {
  try {
    return normalizeBrowserAppearance(raw === null ? null : JSON.parse(raw));
  } catch {
    return { ...defaultBrowserAppearance };
  }
}
function load(key: string) {
  try {
    return { appearance: parse(localStorage.getItem(key)), persistent: true };
  } catch {
    return { appearance: { ...defaultBrowserAppearance }, persistent: false };
  }
}
type AppearanceContext = {
  appearance: BrowserAppearance;
  persistent: boolean;
  updateAppearance: (patch: Partial<BrowserAppearance>) => void;
};
const Context = createContext<AppearanceContext | null>(null);
export function useBrowserAppearance() {
  const context = useContext(Context);
  if (!context) throw new Error("Browser appearance requires an authenticated provider");
  return context;
}
function ActorAppearance({ actorId, children }: { actorId: string; children: ReactNode }) {
  const key = appearanceKey(actorId);
  const [state, setState] = useState(() => load(key));
  const current = useRef(state);
  function updateAppearance(patch: Partial<BrowserAppearance>) {
    let appearance = normalizeBrowserAppearance({ ...current.current.appearance, ...patch });
    let persistent = true;
    try {
      // Merge against latest same-account value across tabs rather than overwriting an unrelated field.
      if (current.current.persistent)
        appearance = normalizeBrowserAppearance({ ...parse(localStorage.getItem(key)), ...patch });
      localStorage.setItem(key, JSON.stringify(appearance));
    } catch {
      persistent = false;
    }
    current.current = { appearance, persistent };
    setState(current.current);
  }
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-timestate-density", state.appearance.density);
    root.setAttribute("data-timestate-zoom", String(state.appearance.zoom));
    return () => {
      root.removeAttribute("data-timestate-density");
      root.removeAttribute("data-timestate-zoom");
    };
  }, [state.appearance.density, state.appearance.zoom]);
  useLayoutEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      const next = load(key);
      current.current = next;
      setState(next);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  return <Context.Provider value={{ ...state, updateAppearance }}>{children}</Context.Provider>;
}
/** Local appearance belongs to the signed-in actor and browser, not a shared session or server. */
export function BrowserAppearanceProvider({
  actorId,
  children,
}: {
  actorId: string;
  children: ReactNode;
}) {
  return (
    <ActorAppearance key={actorId} actorId={actorId}>
      {children}
    </ActorAppearance>
  );
}
