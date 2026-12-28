"use client";

import { Home, MoreHorizontal, Slash } from "lucide-react";
import {
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from "react";

import { Badge } from "@timestate/packages-ui/components/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@timestate/packages-ui/components/breadcrumb";
import { Button } from "@timestate/packages-ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from "@timestate/packages-ui/components/dropdown-menu";
import { Popover, PopoverPopup } from "@timestate/packages-ui/components/popover";
import {
  PreviewCard,
  PreviewCardPopup,
  PreviewCardTrigger,
} from "@timestate/packages-ui/components/preview-card";

export type BreadcrumbChild = {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
  active?: boolean;
};

export type BreadcrumbEntry = {
  id: string;
  label: string;
  href?: string;
  icon?: ReactNode;
  iconOnly?: boolean;
  children?: readonly BreadcrumbChild[];
  childrenLabel?: string;
  count?: number;
  countLabel?: string;
  badge?: {
    label: string;
    variant?: "default" | "secondary" | "outline" | "destructive";
    accessibleLabel?: string;
  };
};

export type BreadcrumbsProps = {
  items: readonly BreadcrumbEntry[];
  home?: { href: string; label: string; icon?: ReactNode };
  maxVisible?: number;
  label?: string;
  overflowLabel?: string;
  separator?: ReactNode;
  className?: string;
  onNavigate?: (href: string) => void;
};

function navigate(
  event: MouseEvent<HTMLAnchorElement>,
  href: string,
  onNavigate?: (href: string) => void,
) {
  if (
    !onNavigate ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();
  onNavigate(href);
}

function EntryLabel({ item }: { item: BreadcrumbEntry }) {
  return (
    <>
      {item.icon && (
        <span aria-hidden="true" className="shrink-0 [&>svg]:size-3.5">
          {item.icon}
        </span>
      )}
      <span className={item.iconOnly ? "sr-only" : "max-w-40 truncate sm:max-w-56"}>
        {item.label}
      </span>
      {typeof item.count === "number" && Number.isFinite(item.count) && (
        <span className="inline-flex shrink-0 min-w-4 h-4 items-center justify-center rounded-sm bg-muted px-1 text-[0.625rem] leading-none tabular-nums text-muted-foreground">
          <span aria-hidden="true">{item.count}</span>
          <span className="sr-only">{item.countLabel ?? String(item.count)}</span>
        </span>
      )}
      {item.badge && (
        <Badge variant={item.badge.variant ?? "secondary"} className="h-4 px-1.5 py-0">
          <span aria-hidden="true">{item.badge.label}</span>
          <span className="sr-only">{item.badge.accessibleLabel ?? item.badge.label}</span>
        </Badge>
      )}
    </>
  );
}

function ChildLinks({
  item,
  onNavigate,
}: {
  item: BreadcrumbEntry;
  onNavigate?: BreadcrumbsProps["onNavigate"];
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <p className="px-2 py-1 font-medium text-muted-foreground text-xs">{item.label}</p>
      {item.children?.map((child) => (
        <a
          key={child.id}
          href={child.href}
          onClick={(event) => navigate(event, child.href, onNavigate)}
          aria-current={child.active ? "page" : undefined}
          className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-accent hover:text-accent-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {child.icon && (
            <span className="shrink-0 [&>svg]:size-3.5" aria-hidden>
              {child.icon}
            </span>
          )}
          <span>{child.label}</span>
        </a>
      ))}
    </div>
  );
}

function RelatedCrumb({
  item,
  current,
  onNavigate,
}: {
  item: BreadcrumbEntry;
  current: boolean;
  onNavigate?: BreadcrumbsProps["onNavigate"];
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const anchor = useRef<HTMLElement>(null);
  const bindAnchor = useCallback((node: HTMLAnchorElement | null) => {
    anchor.current = node;
  }, []);
  const label = <EntryLabel item={item} />;
  const clickable = !current && Boolean(item.href);
  const hasChildren = Boolean(item.children?.length);
  const style =
    "inline-flex min-w-0 items-center gap-1 rounded-sm focus-visible:ring-2 focus-visible:ring-ring";
  const linkStyle = `${style} cursor-pointer hover:underline focus-visible:underline`;
  const staticStyle = `${style} cursor-default no-underline`;
  const reveal = () => {
    setPreviewOpen(false);
    setKeyboardOpen(true);
  };

  function activate(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowDown" || event.key === " " || (!clickable && event.key === "Enter")) {
      event.preventDefault();
      reveal();
    }
  }

  function childNavigation(href: string) {
    setPreviewOpen(false);
    setKeyboardOpen(false);
    if (onNavigate) onNavigate(href);
    else window.location.assign(href);
  }

  function parentNavigation(event: MouseEvent<HTMLAnchorElement>) {
    setPreviewOpen(false);
    setKeyboardOpen(false);
    navigate(event, item.href ?? "", onNavigate);
  }

  if (!hasChildren) {
    if (current) return <BreadcrumbPage className={staticStyle}>{label}</BreadcrumbPage>;
    if (item.href)
      return (
        <BreadcrumbLink href={item.href} className={linkStyle} onClick={parentNavigation}>
          {label}
        </BreadcrumbLink>
      );
    return <span className={staticStyle}>{label}</span>;
  }

  const shared = {
    title: item.childrenLabel ?? item.label,
    "aria-haspopup": "dialog" as const,
    "aria-expanded": keyboardOpen,
    onKeyDown: activate,
    onFocus: () => setPreviewOpen(true),
    onBlur: () => setPreviewOpen(false),
  };
  const content = clickable ? (
    <BreadcrumbLink {...shared} href={item.href} onClick={parentNavigation} className={linkStyle}>
      {label}
    </BreadcrumbLink>
  ) : (
    <Button
      {...shared}
      type="button"
      variant="ghost"
      size="xs"
      aria-current={current ? "page" : undefined}
      onClick={reveal}
      className={`${staticStyle} h-auto min-h-0 border-0 bg-transparent p-0 font-normal text-xs hover:bg-transparent hover:text-current`}
    >
      {label}
    </Button>
  );

  return (
    <>
      <PreviewCard
        open={previewOpen && !keyboardOpen}
        onOpenChange={(open) => setPreviewOpen(open && !keyboardOpen)}
      >
        <PreviewCardTrigger ref={bindAnchor} render={content} delay={250} closeDelay={250} />
        <PreviewCardPopup
          anchor={anchor}
          align="start"
          sideOffset={4}
          className="w-max max-w-[calc(100vw-1rem)] p-1"
        >
          <ChildLinks item={item} onNavigate={childNavigation} />
        </PreviewCardPopup>
      </PreviewCard>
      <Popover open={keyboardOpen} onOpenChange={setKeyboardOpen}>
        <PopoverPopup
          anchor={anchor}
          align="start"
          sideOffset={4}
          tooltipStyle
          className="w-max max-w-[calc(100vw-1rem)]"
          aria-label={item.childrenLabel ?? item.label}
          finalFocus={anchor}
        >
          <ChildLinks item={item} onNavigate={childNavigation} />
        </PopoverPopup>
      </Popover>
    </>
  );
}

export function BreadcrumbTrail({
  items,
  home,
  maxVisible = 4,
  label = "Breadcrumb",
  overflowLabel = "More ancestors",
  separator,
  className,
  onNavigate,
}: BreadcrumbsProps) {
  const all: BreadcrumbEntry[] = home
    ? [
        {
          id: "__home",
          label: home.label,
          href: home.href,
          icon: home.icon ?? <Home />,
          iconOnly: true,
        },
        ...items,
      ]
    : [...items];
  const limit = Number.isFinite(maxVisible) ? Math.max(3, Math.floor(maxVisible)) : 4;
  const collapsed = all.length > limit;
  const hidden = collapsed ? all.slice(1, all.length - (limit - 2)) : [];
  const first = all[0];
  if (!first) return null;
  const visible = collapsed ? [first, ...all.slice(-(limit - 2))] : all;
  return (
    <Breadcrumb aria-label={label} className={className}>
      <BreadcrumbList className="min-w-0 gap-1.5">
        {visible.map((item, index) => {
          const current = index === visible.length - 1;
          return (
            <Fragment key={item.id}>
              {index > 0 && <BreadcrumbSeparator>{separator ?? <Slash />}</BreadcrumbSeparator>}
              {index === 1 && collapsed && (
                <>
                  <BreadcrumbItem>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button variant="ghost" size="icon-sm" aria-label={overflowLabel} />
                        }
                      >
                        <MoreHorizontal />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        {hidden.map((ancestor) =>
                          ancestor.href ? (
                            <DropdownMenuLinkItem
                              key={ancestor.id}
                              render={
                                <a
                                  href={ancestor.href}
                                  onClick={(event) =>
                                    navigate(event, ancestor.href ?? "", onNavigate)
                                  }
                                />
                              }
                            >
                              <EntryLabel item={ancestor} />
                            </DropdownMenuLinkItem>
                          ) : (
                            <DropdownMenuItem key={ancestor.id} disabled>
                              <EntryLabel item={ancestor} />
                            </DropdownMenuItem>
                          ),
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator>{separator ?? <Slash />}</BreadcrumbSeparator>
                </>
              )}
              <BreadcrumbItem className="min-w-0">
                <RelatedCrumb item={item} current={current} onNavigate={onNavigate} />
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export const BreadcrumbsKit = { Trail: BreadcrumbTrail };
