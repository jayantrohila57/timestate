"use client";

import type { ComponentProps } from "react";
import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { Switch } from "@timestate/packages-ui/components/switch";

import { defineFieldPlugin } from "../core.js";

export type SwitchFieldProps = FieldBaseProps &
  FieldValueProps<boolean> &
  Omit<ComponentProps<typeof Switch>, keyof FieldBaseProps | keyof FieldValueProps<boolean>>;
export function SwitchField({
  label,
  description: _description,
  error,
  hidden,
  hideLabel: _hideLabel,
  locale,
  loading,
  value,
  defaultValue,
  onValueChange,
  onCheckedChange,
  ...props
}: SwitchFieldProps) {
  if (hidden) return null;
  return (
    <Switch
      {...props}
      checked={value ?? props.checked}
      defaultChecked={defaultValue ?? props.defaultChecked}
      lang={locale}
      disabled={props.disabled || loading || props.readOnly}
      aria-label={
        props["aria-label"] ??
        (props["aria-labelledby"] ? undefined : typeof label === "string" ? label : undefined)
      }
      aria-invalid={error ? true : undefined}
      onCheckedChange={(checked, event) => {
        onCheckedChange?.(checked, event);
        onValueChange?.(checked);
      }}
    />
  );
}
export const switchPlugin = defineFieldPlugin<boolean, SwitchFieldProps>({
  id: "switch",
  Component: SwitchField,
  empty: false,
  validate: () => undefined,
});
