"use client";

import type { ComponentProps } from "react";
import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { ComboboxInput } from "@timestate/packages-ui/components/combobox";

import { defineFieldPlugin, FieldShell } from "../core.js";

/** The surrounding async Combobox owns navigation and selection; this plugin owns its accessible input. */
export type ComboboxSearchFieldProps = FieldBaseProps &
  FieldValueProps<string> &
  Omit<
    ComponentProps<typeof ComboboxInput>,
    keyof FieldBaseProps | keyof FieldValueProps<string>
  > & { controlClassName?: string };
export function ComboboxSearchField({
  label,
  description,
  error,
  required,
  disabled,
  readOnly,
  loading,
  hidden,
  hideLabel,
  locale,
  dir,
  id,
  className,
  controlClassName,
  value: _value,
  defaultValue: _defaultValue,
  onValueChange,
  onChange,
  onBlur,
  ...props
}: ComboboxSearchFieldProps) {
  return (
    <FieldShell
      {...{
        label,
        description,
        error,
        required,
        disabled,
        loading,
        hidden,
        hideLabel,
        locale,
        dir,
        id,
        className,
      }}
    >
      {(control) => (
        <ComboboxInput
          {...props}
          {...control}
          {...(readOnly === undefined ? {} : { readOnly })}
          {...(onBlur === undefined ? {} : { onBlur })}
          {...(controlClassName === undefined ? {} : { className: controlClassName })}
          onChange={(event) => {
            onChange?.(event);
            onValueChange?.(event.currentTarget.value);
          }}
        />
      )}
    </FieldShell>
  );
}
export const comboboxSearchPlugin = defineFieldPlugin<string, ComboboxSearchFieldProps>({
  id: "combobox-search",
  Component: ComboboxSearchField,
  empty: "",
  validate: () => undefined,
});
