"use client";

import { ArrowUpRightIcon, MousePointerClick, SearchIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { InlineTextField } from "@timestate/feature-field-kit";
import { Button } from "@timestate/packages-ui/components/button";
import {
  Dialog,
  DialogDescription,
  DialogPopup,
  DialogTitle,
} from "@timestate/packages-ui/components/dialog";

import { useUiActionRegistry } from "./ui-action-provider.js";
import {
  matchesCommand,
  type UiActionResult,
  type UiActionView,
  type UiNavigationCommand,
} from "./ui-action-registry.js";

export type UiCommandPaletteLabels = {
  title: string;
  description: string;
  placeholder: string;
  navigation: string;
  actions: string;
  empty: string;
  cancel: string;
  confirm: string;
  failed: string;
  unavailable: string;
  trigger: string;
  all: string;
  keyboardHint: string;
};
type Command =
  | { kind: "navigation"; item: UiNavigationCommand }
  | { kind: "action"; item: UiActionView };
export function UiCommandPalette({
  navigation,
  labels,
}: {
  navigation: readonly UiNavigationCommand[];
  labels: UiCommandPaletteLabels;
}) {
  const registry = useUiActionRegistry();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [filter, setFilter] = useState<"all" | "navigation" | "action">("all");
  const [feedback, setFeedback] = useState("");
  const [confirmation, setConfirmation] =
    useState<Extract<UiActionResult, { status: "confirmation" }>>();
  const opener = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const commands: Command[] = [
    ...navigation
      .filter((item) => matchesCommand(query, item.label, item.keywords))
      .map((item) => ({ kind: "navigation" as const, item })),
    ...registry
      .list("searchable")
      .filter((item) => matchesCommand(query, item.action.label, item.action.keywords))
      .map((item) => ({ kind: "action" as const, item })),
  ].filter((command) => filter === "all" || command.kind === filter);
  const activeIndex = Math.min(active, Math.max(0, commands.length - 1));
  function close() {
    if (confirmation) registry.cancel(confirmation.token);
    setConfirmation(undefined);
    setOpen(false);
    setQuery("");
    setFilter("all");
    setActive(0);
    setFeedback("");
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.altKey ||
        event.shiftKey ||
        event.key.toLowerCase() !== "k" ||
        event.isComposing ||
        event.repeat ||
        event.defaultPrevented
      )
        return;
      if (
        !open &&
        event.target instanceof HTMLElement &&
        event.target.closest("input,textarea,select,[contenteditable=true],[role=textbox]")
      )
        return;
      event.preventDefault();
      if (open) {
        close();
        return;
      }
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, confirmation, registry]);
  useEffect(() => {
    if (open && !confirmation) input.current?.focus();
  }, [open, confirmation]);
  useEffect(() => {
    if (open && commands.length)
      document.getElementById(`${id}-${activeIndex}`)?.scrollIntoView?.({ block: "nearest" });
  }, [open, id, activeIndex, commands.length]);
  function settle(result: UiActionResult) {
    if (result.status === "confirmation") setConfirmation(result);
    else if (result.status === "completed") close();
    else setFeedback(result.status === "failed" ? labels.failed : labels.unavailable);
  }
  async function invoke(command: Command) {
    setFeedback("");
    if (command.kind === "navigation") {
      try {
        await command.item.run();
        close();
      } catch {
        setFeedback(labels.failed);
      }
    } else if (command.item.enabled) settle(await registry.request(command.item.action.id));
  }
  return (
    <>
      <Button
        variant="outline"
        size="icon"
        aria-label={labels.trigger}
        title={labels.trigger}
        onClick={(event) => {
          opener.current = event.currentTarget;
          setOpen(true);
        }}
      >
        <SearchIcon aria-hidden className="size-4" />
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next) setOpen(true);
          else close();
        }}
      >
        <DialogPopup
          className={
            confirmation ? "gap-3 p-4 sm:max-w-lg" : "gap-0 overflow-hidden p-0 sm:max-w-xl"
          }
          bottomStickOnMobile={false}
          finalFocus={() => (opener.current?.isConnected ? opener.current : false)}
        >
          <DialogTitle className={confirmation ? undefined : "sr-only"}>
            {confirmation?.details.title ?? labels.title}
          </DialogTitle>
          <DialogDescription className={confirmation ? undefined : "sr-only"}>
            {confirmation?.details.description ?? labels.description}
          </DialogDescription>
          {confirmation ? (
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  registry.cancel(confirmation.token);
                  setConfirmation(undefined);
                }}
              >
                {confirmation.details.cancelLabel ?? labels.cancel}
              </Button>
              <Button
                variant={confirmation.destructive ? "destructive" : "default"}
                onClick={async () => {
                  const token = confirmation.token;
                  setConfirmation(undefined);
                  settle(await registry.confirm(token));
                }}
              >
                {confirmation.details.confirmLabel ?? labels.confirm}
              </Button>
            </div>
          ) : (
            <>
              <div
                data-slot="command-search-header"
                className="flex shrink-0 items-center gap-2 border-b px-3 py-2 pe-12"
              >
                <SearchIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                <InlineTextField
                  label={labels.placeholder}
                  ref={input}
                  unstyled
                  className="min-w-0 flex-1 text-sm [&_[data-slot=input]]:px-0"
                  aria-label={labels.placeholder}
                  role="combobox"
                  aria-expanded={true}
                  aria-controls={id}
                  aria-activedescendant={commands.length ? `${id}-${activeIndex}` : undefined}
                  autoComplete="off"
                  placeholder={labels.placeholder}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  onKeyDown={(event) => {
                    if (event.nativeEvent.isComposing || !commands.length) return;
                    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                      event.preventDefault();
                      setActive(
                        (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + commands.length) %
                          commands.length,
                      );
                    } else if (event.key === "Enter") {
                      event.preventDefault();
                      const command = commands[activeIndex];
                      if (command) void invoke(command);
                    }
                  }}
                />
              </div>
              <fieldset
                className="m-0 flex shrink-0 flex-wrap items-center gap-1 border-0 px-2 py-1.5"
                aria-label={labels.title}
              >
                {(["all", "navigation", "action"] as const).map((value) => (
                  <Button
                    key={value}
                    size="xs"
                    className="h-7 px-2 text-xs"
                    variant={filter === value ? "secondary" : "ghost"}
                    aria-pressed={filter === value}
                    onClick={() => {
                      setFilter(value);
                      setActive(0);
                      input.current?.focus();
                    }}
                  >
                    {value === "all"
                      ? labels.all
                      : value === "navigation"
                        ? labels.navigation
                        : labels.actions}
                  </Button>
                ))}
              </fieldset>
              <div
                id={id}
                role="listbox"
                aria-label={labels.title}
                data-slot="command-results"
                className="min-h-0 max-h-[min(26rem,52vh)] overflow-x-hidden overflow-y-auto overscroll-contain px-1.5 pb-1 [scrollbar-gutter:stable]"
              >
                {(["navigation", "action"] as const).map((kind) => {
                  const group = commands
                    .map((command, index) => ({ command, index }))
                    .filter(({ command }) => command.kind === kind);
                  return group.length ? (
                    <fieldset
                      key={kind}
                      className="m-0 min-w-0 border-0 p-0"
                      aria-label={kind === "navigation" ? labels.navigation : labels.actions}
                    >
                      <div
                        className="flex items-center justify-between gap-2 px-2 py-1.5 text-xs font-medium text-muted-foreground"
                        aria-hidden="true"
                      >
                        <span>{kind === "navigation" ? labels.navigation : labels.actions}</span>
                        <span className="tabular-nums">{group.length}</span>
                      </div>
                      {group.map(({ command, index }) => {
                        const action = command.kind === "action" ? command.item : undefined;
                        const key =
                          command.kind === "navigation" ? command.item.id : command.item.action.id;
                        const label =
                          command.kind === "navigation"
                            ? command.item.label
                            : command.item.action.label;
                        return (
                          <div
                            key={key}
                            id={`${id}-${index}`}
                            role="option"
                            tabIndex={-1}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                void invoke(command);
                              }
                            }}
                            aria-selected={activeIndex === index}
                            aria-disabled={action ? !action.enabled : false}
                            className="flex min-h-9 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-selected:bg-accent aria-disabled:opacity-50"
                            onPointerMove={() => setActive(index)}
                            onClick={() => void invoke(command)}
                          >
                            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted/60 text-muted-foreground [&_svg]:size-4">
                              {command.kind === "navigation"
                                ? (command.item.icon ?? <ArrowUpRightIcon aria-hidden />)
                                : (action?.action.icon ?? <MousePointerClick aria-hidden />)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-medium leading-5">{label}</span>
                              {(command.kind === "navigation"
                                ? command.item.description
                                : action?.action.description) && (
                                <span className="block truncate text-xs leading-4 text-muted-foreground">
                                  {command.kind === "navigation"
                                    ? command.item.description
                                    : action?.action.description}
                                </span>
                              )}
                            </span>
                            {action?.reason && (
                              <span className="ms-auto max-w-[38%] shrink text-end text-xs text-muted-foreground">
                                {action.reason}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </fieldset>
                  ) : null;
                })}
                {!commands.length && (
                  <p role="status" className="p-3 text-sm text-muted-foreground">
                    {labels.empty}
                  </p>
                )}
              </div>
              <div
                data-slot="command-keyboard-footer"
                className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-muted/25 px-3 py-2 text-xs text-muted-foreground"
              >
                <span className="min-w-0">{labels.keyboardHint}</span>
                <span className="shrink-0 tabular-nums" aria-hidden="true">
                  {commands.length}
                </span>
              </div>
            </>
          )}
          {feedback && (
            <p
              role="alert"
              className={
                confirmation ? "text-sm text-destructive" : "px-3 pb-2 text-sm text-destructive"
              }
            >
              {feedback}
            </p>
          )}
        </DialogPopup>
      </Dialog>
    </>
  );
}
