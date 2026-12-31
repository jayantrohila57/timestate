"use client";

import type { FieldBaseProps, FieldOption, FieldValueProps } from "../core.js";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@timestate/packages-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@timestate/packages-ui/components/dropdown-menu";

import { defineFieldPlugin, FieldShell, requiredIssue, useFieldKitLocalization } from "../core.js";

export type MenuSelectFieldProps = FieldBaseProps &
  FieldValueProps<string | null> & {
    options: readonly FieldOption[];
    placeholder?: string | undefined;
    compact?: boolean;
  };

/** Compact keyboard-accessible FieldKit choice trigger for toolbars and popovers. */
export function MenuSelectField({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  compact = false,
  ...field
}: MenuSelectFieldProps) {
  const localized = useFieldKitLocalization({ locale: field.locale, dir: field.dir });
  const [internal, setInternal] = useState(defaultValue ?? null);
  const [menuOpen, setMenuOpen] = useState(false);
  const current = value === undefined ? internal : value;
  const currentLabel =
    options.find((option) => option.value === current)?.label ?? placeholder ?? "";
  const currentId = useId();
  return (
    <FieldShell {...field}>
      {(control) => (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            render={
              <Button
                {...control}
                aria-labelledby={`${control["aria-labelledby"]} ${currentId}`}
                className={
                  compact
                    ? "h-7 w-full min-w-0 justify-between gap-1.5 px-2 text-xs sm:h-7"
                    : "h-9 w-full min-w-0 justify-between gap-1.5 px-2.5 text-sm sm:h-8"
                }
                disabled={control.disabled || field.readOnly}
                variant="outline"
                size="sm"
                type="button"
                title={typeof field.label === "string" ? field.label : undefined}
                onBlur={field.onBlur}
              >
                <span id={currentId} className="min-w-0 truncate">
                  {localized.text(currentLabel)}
                </span>
                <ChevronDown aria-hidden className="size-3.5 shrink-0 opacity-70" />
              </Button>
            }
          />
          <DropdownMenuContent align="start" className="min-w-28 max-w-[calc(100vw-1rem)]">
            <DropdownMenuRadioGroup
              value={current ?? ""}
              onValueChange={(next) => {
                if (
                  next !== "" &&
                  !options.some((option) => option.value === next && !option.disabled)
                )
                  return;
                if (next === "" && placeholder === undefined) return;
                const selected = next || null;
                if (value === undefined) setInternal(selected);
                setMenuOpen(false);
                onValueChange?.(selected);
              }}
            >
              {placeholder !== undefined && (
                <DropdownMenuRadioItem value="">
                  {localized.text(placeholder)}
                </DropdownMenuRadioItem>
              )}
              {options.map((option) => (
                <DropdownMenuRadioItem
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  {localized.text(option.label)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </FieldShell>
  );
}

export const menuSelectPlugin = defineFieldPlugin<string | null, MenuSelectFieldProps>({
  id: "menu-select",
  Component: MenuSelectField,
  empty: null,
  validate: (value, options) =>
    value === null
      ? options.required
        ? requiredIssue
        : undefined
      : options.options.some((option) => option.value === value && !option.disabled)
        ? undefined
        : { key: "field.select.invalid", fallback: "Choose an available option." },
});
