import { spinnerDuration, spinnerSegments } from "@timestate/packages-ui/components/spinner";

import { shellViewTransitionCss } from "./view-transition.js";

/** Static pre-React presentation; no session assumptions, data, or interactive links. */
export type StartupApp = "web";

const startupStyle = `<style id="timestate-startup-css">
  body:has(#timestate-startup){margin:0;background:#fafafa}
  .dark body:has(#timestate-startup){background:#111}
  #timestate-startup{--startup-bg:#fff;--startup-sidebar:#fafafa;--startup-border:#e5e5e5;--startup-muted:#ececec;--startup-fg:#525252;box-sizing:border-box;display:flex;min-height:100svh;background:var(--startup-sidebar);color:var(--startup-fg);font:13px/1.4 system-ui,sans-serif}
  .dark #timestate-startup{--startup-bg:#171717;--startup-sidebar:oklch(0.228 0 0);--startup-border:#303030;--startup-muted:#2c2c2c;--startup-fg:#a3a3a3}
  #timestate-startup *{box-sizing:border-box}
  .ts-startup-sidebar{width:224px;flex-shrink:0;padding-inline:8px;overflow:hidden;display:flex;flex-direction:column}
  .ts-startup-brand{height:50px;display:flex;align-items:center;gap:6px;padding-inline:4px}
  .ts-startup-mark{width:24px;height:24px;border-radius:6px;background:var(--startup-muted);flex-shrink:0}
  .ts-startup-brand-divider{width:1px;height:16px;background:var(--startup-border);opacity:.6;flex-shrink:0}
  .ts-startup-brand-logo{width:24px;height:24px;border-radius:6px;background:var(--startup-muted);flex-shrink:0}
  .ts-startup-title{width:72px;height:11px;border-radius:3px;background:var(--startup-muted)}
  .ts-startup-rule{height:1px;background:var(--startup-border);opacity:.6;margin:0 0 8px}
  .ts-startup-row{height:28px;display:flex;gap:8px;align-items:center;padding-inline:8px}
  .ts-startup-icon{width:14px;height:14px;border-radius:3px;background:var(--startup-muted)}
  .ts-startup-footer{margin-block-start:auto;padding-block-end:6px}
  .ts-startup-line{height:9px;width:78px;border-radius:3px;background:var(--startup-muted)}
  .ts-startup-inset{min-width:0;flex:1;display:flex;flex-direction:column;margin:6px;margin-inline-start:0;border:1px solid var(--startup-border);border-radius:9px;background:var(--startup-bg);overflow:hidden}
  .ts-startup-header{height:44px;flex-shrink:0;border-bottom:1px solid var(--startup-border);padding:0 12px;display:flex;gap:12px;align-items:center}
  .ts-startup-breadcrumb{width:104px;height:10px;border-radius:3px;background:var(--startup-muted)}
  .ts-startup-actions{margin-inline-start:auto;display:flex;align-items:center;gap:10px}
  .ts-startup-content{flex:1;min-height:180px;display:grid;place-items:center}
  .ts-startup-status{display:flex;align-items:center;gap:8px}
  .ts-startup-spinner{width:14px;height:14px;flex-shrink:0;animation:ts-startup-spin ${spinnerDuration} steps(12,end) infinite}
  @keyframes ts-startup-spin{to{transform:rotate(360deg)}}
  ${shellViewTransitionCss}
  html[data-ts-startup-layout=public] .ts-startup-sidebar{display:none}
  html[data-ts-startup-layout=public] .ts-startup-inset{margin:6px}
  html[data-ts-startup-layout=public] .ts-startup-header{border-bottom:0;background:transparent;box-shadow:none}
  @media(min-width:768px){html[data-ts-startup-layout=public] .ts-startup-inset{position:relative;isolation:isolate}html[data-ts-startup-layout=public] .ts-startup-inset::before{content:"";position:absolute;inset-block:0;inset-inline-start:calc((100% - 1px)/2);inset-inline-end:0;background:var(--startup-sidebar);border-inline-start:1px solid var(--startup-border);z-index:-1}html[data-ts-startup-layout=public] .ts-startup-status{position:relative;justify-self:center;margin-inline-start:50%}}
    @media(max-width:767px){.ts-startup-sidebar{display:none}.ts-startup-inset,html[data-ts-startup-layout=public] .ts-startup-inset{margin:0;border:0;border-radius:0}.ts-startup-header{height:45px}}
  @media(prefers-reduced-motion:reduce){
    .ts-startup-spinner{animation:none}
  }
</style>`;

const startupMarkup = `<div id="timestate-startup" aria-busy="true">
  <aside class="ts-startup-sidebar" aria-hidden="true">
    <div class="ts-startup-brand"><span class="ts-startup-brand-logo"></span><span class="ts-startup-title"></span></div>
    <div class="ts-startup-rule"></div>
    ${Array.from({ length: 5 }, () => '<div class="ts-startup-row"><span class="ts-startup-icon"></span><span class="ts-startup-line"></span></div>').join("")}
    <div class="ts-startup-footer"><div class="ts-startup-rule"></div><div class="ts-startup-row" style="justify-content:flex-end"><span class="ts-startup-icon"></span></div></div>
  </aside>
  <main class="ts-startup-inset">
    <header class="ts-startup-header" aria-hidden="true"><span class="ts-startup-icon"></span><span class="ts-startup-breadcrumb"></span><span class="ts-startup-actions"><span class="ts-startup-icon"></span><span class="ts-startup-mark"></span></span></header>
    <div class="ts-startup-content"><div class="ts-startup-status" role="status" aria-live="polite"><svg class="ts-startup-spinner" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">${spinnerSegments.map(({ transform, opacity }) => `<path d="M12 3v4" transform="${transform}" opacity="${opacity}"/>`).join("")}</svg><span id="ts-startup-message">Loading…</span></div></div>
  </main>
</div><script>;(function(){var m=document.getElementById("ts-startup-message");if(m){var l=document.documentElement.lang;m.textContent=l==="hi-IN"?"लोड हो रहा है…":l==="ur-IN"?"لوڈ ہو رہا ہے…":"Loading…"}})();</script>`;

function startupHead(app: StartupApp) {
  // This inline script runs before any module requests, without fetching data or persisting settings.
  return `<script>;(function(){try{var parts=location.pathname.split('/').filter(Boolean);var locale=parts.find(function(p){return ['en-IN','en-US','ur-IN','hi-IN'].includes(p)})||'en-IN';var root=document.documentElement;root.lang=locale;root.dir=locale==='ur-IN'?'rtl':'ltr';var app=${JSON.stringify(app)};root.dataset.tsStartupApp=app;var publicRoute=parts.length<=1||parts.includes('sign-in')||parts.includes('sign-up')||parts.includes('privacy');root.dataset.tsStartupLayout=publicRoute?'public':'protected';var cookie=document.cookie.split(';').map(function(x){return x.trim()}).find(function(x){return x.startsWith('timestate.theme=')});var mode=cookie?cookie.slice('timestate.theme='.length):null;if(!cookie){try{mode=localStorage.getItem('timestate.theme')||localStorage.getItem('timestate.workspace.theme')}catch(_){}}root.classList.toggle('dark',mode==='dark'||(mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))}catch(_){}})();</script>`;
}

/** Used by Vite in all three SPAs. React replaces the static root contents at first render. */
export function startupShellPlugin(app: StartupApp) {
  return {
    name: "timestate-startup-shell",
    transformIndexHtml(html: string) {
      return html
        .replace("</head>", `${startupStyle}${startupHead(app)}</head>`)
        .replace('<div id="root"></div>', `<div id="root">${startupMarkup}</div>`);
    },
  };
}
