"use client";

import { useEffect, useState } from "react";

const transitionEvent = "timestate:document-navigation";
let scheduled = false;

/** Paint the current shell's loading content before a trusted cross-app document navigation. */
export function navigateAcrossApps(href: string, replace = false) {
  if (scheduled) return;
  scheduled = true;
  window.dispatchEvent(new Event(transitionEvent));
  let finished = false;
  function navigate() {
    if (finished) return;
    finished = true;
    document.removeEventListener("visibilitychange", hidden);
    if (replace) window.location.replace(href);
    else window.location.assign(href);
  }
  function hidden() {
    if (document.visibilityState === "hidden") navigate();
  }
  if (document.visibilityState !== "visible") {
    navigate();
    return;
  }
  document.addEventListener("visibilitychange", hidden);
  requestAnimationFrame(() => requestAnimationFrame(navigate));
}

/** Reset when a previous page is restored by browser Back/Forward cache. */
export function useDocumentNavigationPending() {
  const [pending, setPending] = useState(false);
  useEffect(() => {
    function start() {
      setPending(true);
    }
    function reset() {
      scheduled = false;
      setPending(false);
    }
    window.addEventListener(transitionEvent, start);
    window.addEventListener("pageshow", reset);
    return () => {
      window.removeEventListener(transitionEvent, start);
      window.removeEventListener("pageshow", reset);
    };
  }, []);
  return pending;
}
