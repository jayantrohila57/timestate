"use client";
import type { FieldBaseProps, FieldOption, FieldValueProps } from "../core.js";

import { FieldShell, useFieldKitLocalization } from "../core.js";

/** Same controlled plugin contract as Feature Kit; native mobile-friendly select in Timestate's existing UI. */
export type SelectFieldProps = FieldBaseProps &
  FieldValueProps<string | null> & { options: readonly FieldOption[]; placeholder?: string };
export function SelectField({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  ...field
}: SelectFieldProps) {
  const localized = useFieldKitLocalization({ locale: field.locale, dir: field.dir });
  return (
    <FieldShell {...field}>
      {(control) => (
        <select
          {...control}
          name={field.name}
          value={value === undefined ? undefined : (value ?? "")}
          defaultValue={defaultValue === undefined ? undefined : (defaultValue ?? "")}
          required={field.required}
          disabled={control.disabled || field.readOnly}
          onBlur={field.onBlur}
          onChange={(event) => onValueChange?.(event.currentTarget.value || null)}
          className="h-8 w-full min-w-0 rounded-md border border-input bg-background px-2 text-xs focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
        >
          {placeholder ? <option value="">{localized.text(placeholder)}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {localized.text(option.label)}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}
