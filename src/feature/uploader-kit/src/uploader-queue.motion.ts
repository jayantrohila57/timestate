"use client";

import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
const windowReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const motionSelector = "[data-uploader-motion-key]";

function layoutTop(element: HTMLElement) {
  let top = 0;
  let node: HTMLElement | null = element;
  while (node) {
    top += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return top;
}

/** Animate keyed insertions/reordering, not progress polling or ordinary scroll. */
export function useUploaderConversationMotion(
  ref: RefObject<HTMLDivElement | null>,
  version: string,
) {
  const previous = useRef(new Map<string, number>());
  const animations = useRef(new Map<string, Animation>());
  useLayoutEffect(() => {
    // The version intentionally represents structural changes, not progress counters.
    void version;
    const root = ref.current;
    if (!root) return;
    const base = layoutTop(root);
    const elements = [...root.querySelectorAll<HTMLElement>(motionSelector)];
    const next = new Map(
      elements.map((element) => [
        element.dataset["uploaderMotionKey"] ?? "",
        layoutTop(element) - base,
      ]),
    );
    const old = previous.current;
    previous.current = next;
    if (!old.size || windowReducedMotion()) {
      if (windowReducedMotion()) {
        for (const animation of animations.current.values()) animation.cancel();
        animations.current.clear();
      }
      return;
    }
    for (const element of elements) {
      const key = element.dataset["uploaderMotionKey"] ?? "";
      const ancestor = element.parentElement?.closest<HTMLElement>(motionSelector);
      const ancestorKey = ancestor?.dataset["uploaderMotionKey"];
      if (ancestorKey && !old.has(ancestorKey)) continue;
      const oldTop = old.get(key);
      const nextTop = next.get(key) ?? 0;
      const parentDelta = ancestorKey
        ? (old.get(ancestorKey) ?? 0) - (next.get(ancestorKey) ?? 0)
        : 0;
      const delta = oldTop === undefined ? 0 : oldTop - nextTop - parentDelta;
      if (oldTop !== undefined && Math.abs(delta) < 2) continue;
      animations.current.get(key)?.cancel();
      const keyframes =
        oldTop === undefined
          ? [
              { opacity: 0, transform: "translateY(6px)" },
              { opacity: 1, transform: "translateY(0)" },
            ]
          : [{ transform: `translateY(${delta}px)` }, { transform: "translateY(0)" }];
      if (typeof element.animate !== "function") continue;
      const animation = element.animate(keyframes, {
        duration: oldTop === undefined ? 220 : 280,
        easing,
      });
      animations.current.set(key, animation);
      const remove = () => {
        if (animations.current.get(key) === animation) animations.current.delete(key);
      };
      animation.onfinish = remove;
      animation.oncancel = remove;
    }
  }, [ref, version]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (!media.matches) return;
      for (const animation of animations.current.values()) animation.cancel();
      animations.current.clear();
    };
    media.addEventListener("change", stop);
    return () => {
      media.removeEventListener("change", stop);
      for (const animation of animations.current.values()) animation.cancel();
      animations.current.clear();
    };
  }, []);
}

/** Stay at the active conversation only when the reader is already near its end. */
export function useUploaderConversationScroll(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const node = ref.current;
    const scroll = node?.parentElement;
    if (!(node && scroll)) return;
    let follow = true;
    let programmatic = false;
    let timer: number | undefined;
    const previousMask = scroll.style.maskImage;
    const previousLeadingSpace = node.style.getPropertyValue("--uploader-leading-space");
    const nearEnd = () => scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop < 48;
    const syncSpace = () => {
      const value = `${Math.round(scroll.clientHeight / 2)}px`;
      if (node.style.getPropertyValue("--uploader-leading-space") !== value)
        node.style.setProperty("--uploader-leading-space", value);
    };
    const updateFade = () => {
      const top = scroll.scrollTop > 1;
      const bottom = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop > 1;
      scroll.style.maskImage =
        top || bottom
          ? `linear-gradient(to bottom, ${top ? "transparent 0px, black 10px" : "black 0px"}, ${bottom ? "black calc(100% - 10px), transparent 100%" : "black 100%"})`
          : previousMask;
    };
    const settle = () => {
      programmatic = false;
      follow = nearEnd();
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
      updateFade();
    };
    const stopFollow = () => {
      if (programmatic) scroll.scrollTo({ top: scroll.scrollTop, behavior: "instant" });
      programmatic = false;
      follow = false;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = undefined;
    };
    const onScroll = () => {
      if (!programmatic) follow = nearEnd();
      updateFade();
    };
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY < 0 || !nearEnd()) stopFollow();
    };
    const onKey = (event: KeyboardEvent) => {
      if (
        ["PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"].includes(event.key) &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
      )
        stopFollow();
    };
    const onPointer = (event: PointerEvent) => {
      if (event.target === scroll) stopFollow();
    };
    const followEnd = () => {
      if (!follow || scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 1) return;
      if (windowReducedMotion()) {
        scroll.scrollTop = scroll.scrollHeight;
        return;
      }
      programmatic = true;
      scroll.scrollTo({ top: scroll.scrollHeight, behavior: "smooth" });
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(settle, 600);
    };
    syncSpace();
    // Initial opening must not pull an already-restored sheet through a scroll animation.
    scroll.scrollTop = scroll.scrollHeight;
    const observer = new ResizeObserver(() => {
      syncSpace();
      followEnd();
      updateFade();
    });
    scroll.addEventListener("scroll", onScroll, { passive: true });
    scroll.addEventListener("scrollend", settle);
    scroll.addEventListener("wheel", onWheel, { passive: true });
    scroll.addEventListener("touchmove", stopFollow, { passive: true });
    scroll.addEventListener("keydown", onKey);
    scroll.addEventListener("pointerdown", onPointer);
    scroll.addEventListener("uploader:navigate", stopFollow);
    observer.observe(node);
    observer.observe(scroll);
    updateFade();
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      scroll.removeEventListener("scroll", onScroll);
      scroll.removeEventListener("scrollend", settle);
      scroll.removeEventListener("wheel", onWheel);
      scroll.removeEventListener("touchmove", stopFollow);
      scroll.removeEventListener("keydown", onKey);
      scroll.removeEventListener("pointerdown", onPointer);
      scroll.removeEventListener("uploader:navigate", stopFollow);
      observer.disconnect();
      scroll.style.maskImage = previousMask;
      if (previousLeadingSpace)
        node.style.setProperty("--uploader-leading-space", previousLeadingSpace);
      else node.style.removeProperty("--uploader-leading-space");
    };
  }, [ref]);
}
