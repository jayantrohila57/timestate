import type React from "react";

import { cn } from "../lib/utils.js";

/** Time State's local radial adaptation of the COSS loading primitive. */
export const spinnerSegments = Array.from({ length: 12 }, (_, index) => ({
  transform: `rotate(${index * 30} 12 12)`,
  opacity: (index + 1) / 12,
}));
export const spinnerDuration = "1s";

export function Spinner({
  className,
  size = 24,
  ...props
}: React.ComponentProps<"svg"> & { size?: number | string }): React.ReactElement {
  return (
    <svg
      aria-label={props["aria-hidden"] ? undefined : "Loading"}
      className={cn("timestate-spinner shrink-0", className)}
      role={props["aria-hidden"] ? undefined : "status"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      focusable="false"
      data-slot="spinner"
      {...props}
    >
      {spinnerSegments.map(({ transform, opacity }) => (
        <path key={transform} d="M12 3v4" transform={transform} opacity={opacity} />
      ))}
    </svg>
  );
}
