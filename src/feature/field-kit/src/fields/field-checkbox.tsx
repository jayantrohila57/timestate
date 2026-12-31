"use client";
import type { FieldBaseProps, FieldValueProps } from "../core.js";

import { defineFieldPlugin, FieldShell, requiredIssue } from "../core.js";

export type CheckboxFieldProps = FieldBaseProps & FieldValueProps<boolean>;
export function CheckboxField({
  value,
  defaultValue,
  onValueChange,
  ...field
}: CheckboxFieldProps) {
  return (
    <FieldShell horizontal {...field}>
      {(control) => (
        <input
          {...control}
          type="checkbox"
          name={field.name}
          className="size-4 shrink-0 accent-primary"
          checked={value}
          defaultChecked={defaultValue}
          required={field.required}
          disabled={control.disabled || field.readOnly}
          onBlur={field.onBlur}
          onChange={(event) => onValueChange?.(event.currentTarget.checked)}
        />
      )}
    </FieldShell>
  );
}
export const checkboxPlugin = defineFieldPlugin<boolean, CheckboxFieldProps>({
  id: "checkbox",
  Component: CheckboxField,
  empty: false,
  validate: (value, { required }) => (required && !value ? requiredIssue : undefined),
});
