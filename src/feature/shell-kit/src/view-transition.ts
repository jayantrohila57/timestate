/** Shared progressive-enhancement policy for the SPA routers and the initial document. */
function supportsNativeViewTransitions(): boolean {
  return (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    typeof window.matchMedia === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Skip the first router resolution: the incoming document already owns that transition. */
export function shellViewTransitionOptions():
  | false
  | {
      types: (change: { fromLocation?: unknown; pathChanged: boolean }) => string[] | false;
    } {
  if (
    !(
      supportsNativeViewTransitions() &&
      window.CSS?.supports?.("selector(:active-view-transition-type(a))")
    )
  )
    return false;
  return {
    types: ({ fromLocation, pathChanged }) =>
      fromLocation && pathChanged && supportsNativeViewTransitions() ? ["timestate-page"] : false,
  };
}

const contentTransitionDurationMs = 350;

/** Cross-document opt-in must be visible before the first paint on both sides of navigation. */
export const shellViewTransitionCss = `
  @view-transition{navigation:auto}
  :root{view-transition-name:none}
  .app-shell-content,.app-public-content,.ts-startup-content{view-transition-name:timestate-content}
  ::view-transition{pointer-events:none}
  ::view-transition-group(root),::view-transition-group(timestate-content){animation:none}
  ::view-transition-old(root){display:none}
  ::view-transition-new(root){animation:none}
  ::view-transition-old(timestate-content){animation:${contentTransitionDurationMs}ms ease-in-out both ts-view-fade-out;mix-blend-mode:normal}
  ::view-transition-new(timestate-content){animation:${contentTransitionDurationMs}ms ease-in-out both ts-view-fade-in;mix-blend-mode:normal}
  @keyframes ts-view-fade-out{from{opacity:1}to{opacity:0}}
  @keyframes ts-view-fade-in{from{opacity:0}to{opacity:1}}
  @media(prefers-reduced-motion:reduce){
    @view-transition{navigation:none}
    .app-shell-content,.app-public-content,.ts-startup-content{view-transition-name:none}
    ::view-transition-group(root),::view-transition-group(timestate-content),::view-transition-old(root),::view-transition-new(root),::view-transition-old(timestate-content),::view-transition-new(timestate-content){animation:none!important}
  }
`;
