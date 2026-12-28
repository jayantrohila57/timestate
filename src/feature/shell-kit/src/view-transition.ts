/** Shared progressive-enhancement policy for the SPA routers and the initial document. */
function supportsNativeViewTransitions(): boolean {
  return (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function withinSection(pathname: string, sectionPath: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const section = sectionPath.replace(/\/+$/, "") || "/";
  return path === section || (section !== "/" && path.startsWith(`${section}/`));
}

/** The mounted shared layout describes its route family; no app/domain imports are required. */
function sameTabSection(fromPath: string, toPath: string): boolean {
  const section = document.querySelector<HTMLElement>("[data-shell-section-path]");
  if (!section?.querySelector("[data-shell-section-outlet=true]")) return false;
  const members = section.getAttribute("data-shell-section-members");
  if (members !== null) {
    try {
      const parsed: unknown = JSON.parse(members);
      if (!Array.isArray(parsed)) return false;
      const matches = (pathname: string) =>
        parsed.some((member: unknown) => {
          if (
            !member ||
            typeof member !== "object" ||
            !("path" in member) ||
            typeof member.path !== "string" ||
            !member.path.startsWith("/")
          )
            return false;
          if ("exact" in member && member.exact === true)
            return (
              (pathname.replace(/\/+$/, "") || "/") === (member.path.replace(/\/+$/, "") || "/")
            );
          return withinSection(pathname, member.path);
        });
      return matches(fromPath) && matches(toPath);
    } catch {
      return false;
    }
  }
  const paths = [
    section.getAttribute("data-shell-section-path"),
    section.getAttribute("data-shell-section-public-path"),
  ];
  return paths.some((path) => path && withinSection(fromPath, path) && withinSection(toPath, path));
}

/** Skip the first router resolution: the incoming document already owns that transition. */
export function shellViewTransitionOptions():
  | false
  | {
      types: (change: {
        fromLocation?: { pathname: string };
        toLocation: { pathname: string };
        pathChanged: boolean;
      }) => string[] | false;
    } {
  if (
    !(
      supportsNativeViewTransitions() &&
      window.CSS?.supports?.("selector(:active-view-transition-type(a))")
    )
  )
    return false;
  return {
    types: ({ fromLocation, toLocation, pathChanged }) => {
      if (!(fromLocation && pathChanged && supportsNativeViewTransitions())) return false;
      return sameTabSection(fromLocation.pathname, toLocation.pathname)
        ? ["timestate-section"]
        : ["timestate-page"];
    },
  };
}

const contentTransitionDurationMs = 350;

/** Cross-document opt-in must be visible before the first paint on both sides of navigation. */
export const shellViewTransitionCss = `
  @view-transition{navigation:auto}
  :root{view-transition-name:none;--timestate-view-transition-duration:${contentTransitionDurationMs}ms}
  .app-shell-content,.ts-startup-content{view-transition-name:timestate-content}
  .app-public-content,html[data-ts-startup-layout=public] .ts-startup-content{view-transition-name:timestate-public-content}
  .app-public-content:has([data-public-route-outlet]){view-transition-name:none}
  [data-public-route-outlet]{view-transition-name:timestate-public-content}
  ::view-transition{pointer-events:none}
  ::view-transition-group(root),::view-transition-group(timestate-content),::view-transition-group(timestate-public-content){animation:none}
  ::view-transition-old(root){display:none}
  ::view-transition-new(root){animation:none}
  ::view-transition-old(timestate-content),::view-transition-old(timestate-public-content){animation:var(--timestate-view-transition-duration) ease-in-out both ts-view-fade-out;mix-blend-mode:normal}
  ::view-transition-new(timestate-content),::view-transition-new(timestate-public-content){animation:var(--timestate-view-transition-duration) ease-in-out both ts-view-fade-in;mix-blend-mode:normal}
  @keyframes ts-view-fade-out{from{opacity:1}to{opacity:0}}
  @keyframes ts-view-fade-in{from{opacity:0}to{opacity:1}}
  @media(prefers-reduced-motion:reduce){
    @view-transition{navigation:none}
    .app-shell-content,.app-public-content,.ts-startup-content,[data-public-route-outlet],html[data-ts-startup-layout=public] .ts-startup-content{view-transition-name:none}
    ::view-transition-group(root),::view-transition-group(timestate-content),::view-transition-old(root),::view-transition-new(root),::view-transition-old(timestate-content),::view-transition-new(timestate-content),::view-transition-group(timestate-public-content),::view-transition-old(timestate-public-content),::view-transition-new(timestate-public-content){animation:none!important}
  }
`;
