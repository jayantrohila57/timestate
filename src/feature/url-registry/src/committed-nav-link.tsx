import type { ComponentPropsWithRef } from "react";

import { createLink, useRouterState } from "@tanstack/react-router";

import { isRoutePath } from "@timestate/packages-config/url-registry";

import { committedRoutePathname } from "./committed-path.js";

/** Keep TanStack's native navigation/preload/keyboard behavior, but source aria-current and
 * visual active state from the same committed route as the breadcrumb and group parent. */
function CommittedAnchor({
  activePath,
  includeChildren = false,
  ...props
}: ComponentPropsWithRef<"a"> & { activePath: string; includeChildren?: boolean }) {
  const pathname = useRouterState({ select: committedRoutePathname });
  const active = isRoutePath(pathname, activePath, includeChildren);
  return (
    <a
      {...props}
      aria-current={active ? "page" : undefined}
      data-status={active ? "active" : undefined}
    />
  );
}

export const CommittedNavLink = createLink(CommittedAnchor);
