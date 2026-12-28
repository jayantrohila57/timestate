"use client";

import type { UploaderVisibility, UploaderWorkStatus } from "./uploader.store.js";

import { Check, CircleAlert, Minus, Upload, X } from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { Button } from "@timestate/packages-ui/components/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@timestate/packages-ui/components/sheet";

import { useUploaderKit } from "./uploader.provider.js";

const edge = 16;
const morphDuration = 420;
type Morph = "minimize" | "restore";

function StatusIcon({ phase }: { phase: UploaderWorkStatus["phase"] }) {
  const Icon = phase === "failed" ? CircleAlert : phase === "completed" ? Check : Upload;
  return <Icon aria-hidden="true" className="size-5 shrink-0" />;
}

function formatProgress(progress: number | undefined) {
  return typeof progress === "number" &&
    Number.isFinite(progress) &&
    progress >= 0 &&
    progress <= 100
    ? progress
    : undefined;
}

/** Preserve the host sheet recipe; the morph measures its actual rendered geometry. */
export type UploaderLayoutProps = {
  title: string;
  description: string;
  status: UploaderWorkStatus;
  children?: ReactNode;
  footer?: ReactNode;
  sheetProps?: Omit<
    ComponentProps<typeof SheetContent>,
    | "children"
    | "ref"
    | "className"
    | "style"
    | "showCloseButton"
    | "initialFocus"
    | "finalFocus"
    | "onKeyDown"
  >;
  sheetClassName?: string;
  sheetStyle?: CSSProperties;
  headerClassName?: string;
  bodyClassName?: string;
  controlsClassName?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  cardClassName?: string;
  cardTitle?: string;
  idleLabel?: string;
  closeLabel?: string;
  minimizeLabel?: string;
  restoreLabel?: string;
  progressLabel?: string;
  stepLabel?: (current: number, total: number) => string;
  draftLabel?: (count: number) => string;
};

function measure(element: HTMLElement, settle = false) {
  // A COSS popup may be relative to its viewport. Read viewport coordinates, and on restore
  // measure the settled destination rather than its native transient entrance translation.
  const original = element.style.cssText;
  if (settle)
    Object.assign(element.style, { transition: "none", translate: "none", transform: "none" });
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const bounds = {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius: style.borderRadius,
    background: style.backgroundColor,
    border: style.border,
    shadow: style.boxShadow,
  };
  if (settle) element.style.cssText = original;
  return bounds;
}

/** Find only the backdrop belonging to this popup, for the native and COSS Sheet shapes. */
function ownBackdrop(popup: HTMLElement) {
  const viewport = popup.parentElement?.closest('[data-slot="sheet-viewport"]');
  const container = viewport?.parentElement ?? popup.parentElement;
  return Array.from(container?.children ?? []).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement &&
      child.matches('[data-slot="sheet-backdrop"], [data-slot="sheet-overlay"]'),
  );
}

function snapshot(element: HTMLElement, bounds: ReturnType<typeof measure>) {
  const copy = element.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  copy.removeAttribute("data-uploader-card");
  for (const node of copy.querySelectorAll("[id]")) node.removeAttribute("id");
  Object.assign(copy.style, {
    position: "absolute",
    inset: "0 auto auto 0",
    margin: "0",
    width: `${bounds.width}px`,
    height: `${bounds.height}px`,
    maxWidth: "none",
    maxHeight: "none",
    minWidth: "0",
    minHeight: "0",
    transform: "none",
    translate: "none",
    scale: "none",
    opacity: "1",
    visibility: "visible",
    background: "transparent",
    border: "0",
    boxShadow: "none",
    transition: "none",
    animation: "none",
    pointerEvents: "none",
    overflow: "hidden",
  });
  return copy;
}

export function UploaderLayout({
  title,
  description,
  status,
  children,
  footer,
  sheetProps,
  sheetClassName,
  sheetStyle,
  headerClassName,
  bodyClassName,
  controlsClassName,
  titleClassName,
  descriptionClassName,
  cardClassName,
  cardTitle = title,
  idleLabel = "No files selected",
  closeLabel = "Close",
  minimizeLabel = "Minimize upload",
  restoreLabel = "Restore upload",
  progressLabel = "Upload progress",
  stepLabel = (current, total) => `Step ${current} of ${total}`,
  draftLabel = (count) => (count === 1 ? "1 file ready" : `${count} files ready`),
}: UploaderLayoutProps) {
  const { visibility, open, minimize, dismiss } = useUploaderKit();
  const previous = useRef<UploaderVisibility>("closed");
  const card = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const minimizeTip = useId();
  const closeTip = useId();
  const [mounted, setMounted] = useState(false);
  const [nativeReady, setNativeReady] = useState(() => visibility !== "open");
  const [morph, setMorph] = useState<Morph | null>(null);
  const [settledVisibility, setSettledVisibility] = useState<UploaderVisibility>("closed");
  const focusAfterMorph = useRef<Morph | null>(null);
  const visualHandoff = useRef<(() => void) | null>(null);
  const progress = status.phase === "idle" ? undefined : formatProgress(status.progress);
  const active = status.phase === "active";
  const draft =
    status.phase === "idle" &&
    Number.isSafeInteger(status.draftCount) &&
    (status.draftCount ?? -1) > 0
      ? draftLabel(status.draftCount ?? 0)
      : undefined;
  const steps =
    status.phase !== "idle" &&
    Number.isInteger(status.currentStep) &&
    Number.isInteger(status.totalSteps) &&
    (status.totalSteps ?? 0) > 0 &&
    (status.currentStep ?? -1) >= 0 &&
    (status.currentStep ?? 0) <= (status.totalSteps ?? 0)
      ? stepLabel(status.currentStep ?? 0, status.totalSteps ?? 0)
      : undefined;

  useEffect(() => {
    setMounted(true);
  }, []);
  useEffect(() => {
    if (nativeReady) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setNativeReady(true);
      return;
    }
    // A lazy-mounted layout can receive an already-open store. Give the native Sheet a
    // genuinely painted closed mount before its open state changes. StrictMode cleanup
    // cancels either frame and its re-run schedules the entrance again.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setNativeReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [nativeReady]);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = visibility;
    setSettledVisibility(visibility);
    if (
      !(
        (from === "open" && visibility === "minimized") ||
        (from === "minimized" && visibility === "open")
      )
    ) {
      setMorph(null);
      return;
    }
    const direction = visibility === "minimized" ? "minimize" : "restore";
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof Element.prototype.animate !== "function"
    ) {
      requestAnimationFrame(() => {
        if (direction === "minimize") card.current?.focus();
        else heading.current?.focus();
      });
      return;
    }
    let frameId = 0;
    let attempts = 0;
    const animations: Animation[] = [];
    let backdrop: HTMLElement | undefined;
    let backdropStyle: { opacity: string; transition: string } | undefined;
    let handedOff = false;
    const source = direction === "minimize" ? panel.current : card.current;
    if (!source) return;
    const start = measure(source);
    const shell = document.createElement("div");
    shell.setAttribute("aria-hidden", "true");
    shell.setAttribute("data-uploader-morph", direction);
    shell.inert = true;
    const frame = (bounds: typeof start) => ({
      left: `${bounds.left}px`,
      top: `${bounds.top}px`,
      width: `${bounds.width}px`,
      height: `${bounds.height}px`,
      borderRadius: bounds.borderRadius,
      backgroundColor: bounds.background,
      boxShadow: bounds.shadow,
    });
    Object.assign(shell.style, {
      position: "fixed",
      zIndex: "60",
      overflow: "hidden",
      pointerEvents: "none",
      boxSizing: "border-box",
      border: start.border,
      ...frame(start),
    });
    const sourceSnapshot = snapshot(source, start);
    Object.assign(sourceSnapshot.style, { inset: "auto 0 0 auto" });
    shell.append(sourceSnapshot);
    // Paint the source clone synchronously before hiding either live surface. On restore this
    // holds the card in place even while the native Sheet portal has not mounted its popup yet.
    document.body.append(shell);
    setMorph(direction);
    const finish = () => {
      focusAfterMorph.current = direction;
      // The animation's filled final frame remains visible until React commits the actual
      // destination. A layout effect removes the clone before the next browser paint.
      visualHandoff.current = () => {
        handedOff = true;
        if (backdrop && backdropStyle) {
          if (direction === "minimize") {
            // Native Sheet exits after the morph. Hold the already-faded backdrop at zero
            // until it unmounts so its own close transition cannot flash it back on screen.
            backdrop.style.opacity = "0";
          } else {
            backdrop.style.opacity = backdropStyle.opacity;
            backdrop.style.transition = backdropStyle.transition;
          }
        }
        shell.remove();
        for (const animation of animations) animation.cancel();
      };
      setMorph(null);
    };
    const animateWhenMounted = () => {
      const popup = panel.current;
      const button = card.current;
      if (!(popup && button && popup.getBoundingClientRect().width)) {
        if (attempts++ < 18) frameId = requestAnimationFrame(animateWhenMounted);
        else finish();
        return;
      }
      const destination = direction === "minimize" ? button : popup;
      const end = measure(destination, direction === "restore");
      const destinationSnapshot = snapshot(destination, end);
      Object.assign(destinationSnapshot.style, { inset: "auto 0 0 auto", opacity: "0" });
      shell.append(destinationSnapshot);
      const options: KeyframeAnimationOptions = {
        duration: morphDuration,
        easing: "cubic-bezier(.4,0,.2,1)",
        fill: "both",
      };
      const effect = shell.animate([frame(start), frame(end)], options);
      animations.push(effect);
      // One opaque shell throughout; the destination content follows the source without an
      // empty plateau or a second independently-moving panel.
      animations.push(
        sourceSnapshot.animate(
          [
            { opacity: 1 },
            { opacity: 1, offset: 0.15 },
            { opacity: 0, offset: 0.46 },
            { opacity: 0 },
          ],
          { duration: morphDuration, fill: "both" },
        ),
      );
      animations.push(
        destinationSnapshot.animate(
          [
            { opacity: 0 },
            { opacity: 0, offset: 0.46 },
            { opacity: 1, offset: 0.83 },
            { opacity: 1 },
          ],
          { duration: morphDuration, fill: "both" },
        ),
      );
      backdrop = ownBackdrop(popup);
      if (backdrop) {
        backdropStyle = { opacity: backdrop.style.opacity, transition: backdrop.style.transition };
        const opacity = Number(getComputedStyle(backdrop).opacity);
        backdrop.style.transition = "none";
        animations.push(
          backdrop.animate(
            direction === "minimize"
              ? [{ opacity }, { opacity: 0 }]
              : [{ opacity: 0 }, { opacity: 1 }],
            options,
          ),
        );
      }
      effect.onfinish = finish;
    };
    if (direction === "restore") frameId = requestAnimationFrame(animateWhenMounted);
    else animateWhenMounted();
    return () => {
      cancelAnimationFrame(frameId);
      for (const animation of animations) {
        animation.onfinish = null;
        animation.cancel();
      }
      shell.remove();
      visualHandoff.current = null;
      if (backdrop && backdropStyle && (!handedOff || direction === "minimize")) {
        backdrop.style.opacity = backdropStyle.opacity;
        backdrop.style.transition = backdropStyle.transition;
      }
    };
  }, [visibility]);
  useLayoutEffect(() => {
    if (morph) return;
    visualHandoff.current?.();
    visualHandoff.current = null;
    if (!focusAfterMorph.current) return;
    const direction = focusAfterMorph.current;
    focusAfterMorph.current = null;
    let frames = 0;
    let frameId = 0;
    const focusWhenAvailable = () => {
      const target = direction === "minimize" ? card.current : heading.current;
      if (target && getComputedStyle(target).visibility === "visible") target.focus();
      if (document.activeElement !== target && frames++ < 24)
        frameId = requestAnimationFrame(focusWhenAvailable);
    };
    frameId = requestAnimationFrame(focusWhenAvailable);
    return () => cancelAnimationFrame(frameId);
  }, [morph]);

  return (
    <>
      <Sheet
        open={
          nativeReady &&
          (visibility === "open" ||
            (visibility === "minimized" && (settledVisibility === "open" || morph === "minimize")))
        }
        onOpenChange={(next) => {
          if (next) open();
          else minimize();
        }}
      >
        <SheetContent
          side="right"
          {...sheetProps}
          ref={panel}
          showCloseButton={false}
          initialFocus={heading}
          finalFocus={visibility === "minimized" ? card : undefined}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.defaultPrevented) {
              event.preventDefault();
              minimize();
            }
          }}
          className={sheetClassName}
          style={{
            ...sheetStyle,
            visibility: morph || visibility === "minimized" ? "hidden" : undefined,
          }}
        >
          <SheetHeader className={`relative ${headerClassName ?? ""}`}>
            <div className="min-w-0 pe-16">
              <SheetTitle ref={heading} tabIndex={-1} className={titleClassName}>
                {title}
              </SheetTitle>
              <SheetDescription className={descriptionClassName}>{description}</SheetDescription>
            </div>
            <div
              className={`absolute end-4 top-4 flex items-center gap-1 ${controlsClassName ?? ""}`}
            >
              <span className="group/uploader-control relative inline-flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={minimizeLabel}
                  aria-describedby={minimizeTip}
                  title={minimizeLabel}
                  onClick={minimize}
                >
                  <Minus aria-hidden="true" />
                </Button>
                <span
                  id={minimizeTip}
                  role="tooltip"
                  className="pointer-events-none invisible absolute end-0 top-full z-10 mt-1 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background group-hover/uploader-control:visible group-focus-within/uploader-control:visible"
                >
                  {minimizeLabel}
                </span>
              </span>
              <span className="group/uploader-control relative inline-flex">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={closeLabel}
                  aria-describedby={closeTip}
                  title={closeLabel}
                  onClick={() => dismiss(active)}
                >
                  <X aria-hidden="true" />
                </Button>
                <span
                  id={closeTip}
                  role="tooltip"
                  className="pointer-events-none invisible absolute end-0 top-full z-10 mt-1 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background group-hover/uploader-control:visible group-focus-within/uploader-control:visible"
                >
                  {closeLabel}
                </span>
              </span>
            </div>
          </SheetHeader>
          <div className={`min-h-0 flex-1 overflow-y-auto ${bodyClassName ?? ""}`}>{children}</div>
          {footer}
        </SheetContent>
      </Sheet>
      {mounted &&
        visibility !== "closed" &&
        createPortal(
          <button
            ref={card}
            type="button"
            aria-label={[
              `${restoreLabel}: ${cardTitle}`,
              status.phase === "idle" ? (draft ?? idleLabel) : status.label,
              status.phase !== "idle" ? status.stepLabel : undefined,
              steps,
              progress !== undefined ? `${progressLabel}: ${Math.round(progress)}%` : undefined,
            ]
              .filter(Boolean)
              .join(", ")}
            title={restoreLabel}
            data-uploader-card
            className={`fixed z-40 flex size-28 shrink-0 flex-col items-start justify-center gap-1 whitespace-normal rounded-md border border-border bg-popover p-3 text-start text-popover-foreground shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-ring ${cardClassName ?? ""}`}
            style={{
              width: 112,
              height: 112,
              borderRadius: "var(--radius-md, 8px)",
              right: edge,
              bottom: edge,
              visibility: visibility !== "minimized" || morph ? "hidden" : undefined,
            }}
            onClick={open}
          >
            <StatusIcon phase={status.phase} />
            <span className="w-full truncate text-xs font-medium leading-tight">{cardTitle}</span>
            <span className="w-full line-clamp-2 text-[0.625rem] leading-tight text-muted-foreground">
              {status.phase === "idle" ? (draft ?? idleLabel) : (status.stepLabel ?? status.label)}
            </span>
            {(progress !== undefined || steps) && (
              <span className="flex w-full justify-between gap-1 text-[0.625rem] leading-tight tabular-nums">
                {progress !== undefined && <span>{Math.round(progress)}%</span>}
                {steps && (
                  <span>
                    {status.currentStep}/{status.totalSteps}
                  </span>
                )}
              </span>
            )}
          </button>,
          document.body,
        )}
    </>
  );
}
