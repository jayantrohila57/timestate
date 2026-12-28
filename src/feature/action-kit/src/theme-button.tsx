"use client";

import type { ActionToast, ActionVariant, ThemeMode } from "./action.types.js";

import { Monitor, Moon, Sun } from "lucide-react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@timestate/packages-ui/components/dropdown-menu";
import { Spinner } from "@timestate/packages-ui/components/spinner";

import { useAction } from "./action-runner.js";
import { ActionTooltip } from "./action-tooltip.js";

const themeIcons = { light: Sun, dark: Moon, system: Monitor };
export function ThemeButton({
  value,
  onChange,
  label = "Theme",
  variant = "icon",
  appearance = "ghost",
  toast,
  onError,
  errorMessage = "Could not change theme. Try again.",
  labels = { light: "Light", dark: "Dark", system: "System" },
  tooltipPlacement = "top",
}: {
  value: ThemeMode;
  onChange: (value: ThemeMode) => void | Promise<void>;
  toast?: ActionToast;
  onError?: (error: unknown) => void;
  errorMessage?: string;
  label?: string;
  variant?: ActionVariant;
  appearance?: "ghost" | "outline";
  labels?: Record<ThemeMode, string>;
  tooltipPlacement?: "top" | "bottom-end";
}) {
  const Icon = themeIcons[value];
  const runner = useAction({
    label,
    onAction: () => {},
    ...(toast ? { toast } : {}),
    ...(onError ? { onError } : {}),
  });
  return (
    <>
      <DropdownMenu>
        <ActionTooltip variant={variant} label={label} placement={tooltipPlacement}>
          <DropdownMenuTrigger
            render={
              <Button
                variant={appearance}
                size={variant === "icon" ? "icon" : "default"}
                className={
                  appearance === "outline" && variant === "icon" ? "size-7 sm:size-7" : undefined
                }
                aria-label={label}
                title={label}
                disabled={runner.pending}
                aria-busy={runner.pending}
              />
            }
          >
            {runner.pending ? <Spinner aria-hidden="true" /> : <Icon aria-hidden="true" />}
            {variant === "full" && label}
          </DropdownMenuTrigger>
        </ActionTooltip>
        <DropdownMenuContent align="end" side="bottom" className="action-kit-menu-popup min-w-32">
          <DropdownMenuRadioGroup
            value={value}
            onValueChange={(next) => {
              if (next !== value && (next === "light" || next === "dark" || next === "system"))
                void runner.execute(() => onChange(next));
            }}
          >
            {(["light", "dark", "system"] as const).map((mode) => {
              const ModeIcon = themeIcons[mode];
              return (
                <DropdownMenuRadioItem key={mode} value={mode} className="min-h-7 text-sm">
                  <span className="inline-flex items-center gap-2 whitespace-nowrap">
                    <ModeIcon aria-hidden="true" className="size-4" />
                    {labels[mode]}
                  </span>
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {runner.error && (
        <span role="alert" className="text-xs text-destructive">
          {errorMessage}
        </span>
      )}
    </>
  );
}
