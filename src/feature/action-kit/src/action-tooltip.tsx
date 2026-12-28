"use client";

import type { ReactElement } from "react";
import type { ActionVariant } from "./action.types.js";

import { Tooltip, TooltipPopup, TooltipTrigger } from "@timestate/packages-ui/components/tooltip";

export function ActionTooltip({
  variant,
  label,
  children,
  placement = "top",
}: {
  variant: ActionVariant;
  label: string;
  children: ReactElement<{ "aria-describedby"?: string }>;
  placement?: "top" | "bottom-end";
}) {
  if (variant === "full") return children;
  return (
    <Tooltip disableHoverablePopup>
      <TooltipTrigger render={children} delay={200} closeOnClick />
      <TooltipPopup
        side={placement === "bottom-end" ? "bottom" : "top"}
        align={placement === "bottom-end" ? "end" : "center"}
      >
        {label}
      </TooltipPopup>
    </Tooltip>
  );
}
