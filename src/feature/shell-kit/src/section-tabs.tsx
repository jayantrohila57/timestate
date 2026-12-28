import type { LucideIcon } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";

import { useEffect, useRef } from "react";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@timestate/packages-ui/components/tabs";

export type SectionTab = {
  value: string;
  label: string;
  href: string;
  icon?: LucideIcon;
  indicators?: ReactNode;
};
export type SectionTabsProps = {
  label: string;
  sectionPath: string;
  publicSectionPath?: string;
  /** Explicit tab families when a parent URL also contains independent section layouts. */
  sectionMembers?: readonly { path: string; exact?: boolean }[];
  title: string;
  description: string;
  headingLevel?: 1 | 2;
  actions?: ReactNode;
  items: readonly SectionTab[];
  active: string;
  onNavigate: (href: string) => void;
  children: ReactNode;
};

/** Move focus/selected state through Base UI; the actual route, not local state, selects the tab. */
export function SectionTabs({
  label,
  sectionPath,
  publicSectionPath,
  sectionMembers,
  title,
  description,
  headingLevel = 1,
  actions,
  items,
  active,
  onNavigate,
  children,
}: SectionTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Fuzzy not-found URLs can have an unmatched tab segment. Keep the outlet visible.
  const matching = items.find((item) => item.value === active);
  const selected = active === "" ? null : (matching ?? items[0])?.value;
  const Heading = headingLevel === 1 ? "h1" : "h2";
  useEffect(() => {
    const container = scrollRef.current;
    const activeTab = container?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!(container && activeTab)) return;

    function showActiveTab() {
      if (!(container && activeTab)) return;
      const bounds = container.getBoundingClientRect();
      const tabBounds = activeTab.getBoundingClientRect();
      if (tabBounds.left < bounds.left) container.scrollBy({ left: tabBounds.left - bounds.left });
      else if (tabBounds.right > bounds.right)
        container.scrollBy({ left: tabBounds.right - bounds.right });
    }
    showActiveTab();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(showActiveTab);
    observer.observe(container);
    return () => observer.disconnect();
  }, [selected]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    onNavigate(href);
  }

  return (
    <section
      className="app-section-panel"
      data-shell-section-path={sectionPath}
      data-shell-section-public-path={publicSectionPath}
      data-shell-section-members={sectionMembers ? JSON.stringify(sectionMembers) : undefined}
    >
      <header className="app-section-heading">
        <div className="app-section-heading-text">
          <Heading>{title}</Heading>
          <p>{description}</p>
        </div>
        {actions && <div className="app-section-heading-actions">{actions}</div>}
      </header>
      <Tabs value={selected ?? null} className="app-section-tabs">
        <div ref={scrollRef} className="app-section-tab-scroll">
          <TabsList
            variant="underline"
            size="sm"
            aria-label={label}
            className="app-section-tab-list"
          >
            {items.map((item) => (
              <TabsTab
                key={item.value}
                value={item.value}
                nativeButton={false}
                render={<a href={item.href} onClick={(event) => navigate(event, item.href)} />}
              >
                {item.icon && <item.icon aria-hidden className="size-3.5" />}
                {item.label}
                {item.indicators}
              </TabsTab>
            ))}
          </TabsList>
        </div>
        {selected === null && (
          <div className="app-section-tab-content" data-shell-section-outlet="true">
            {children}
          </div>
        )}
        {items.map((item) => (
          <TabsPanel
            key={item.value}
            value={item.value}
            className="app-section-tab-content"
            data-shell-section-outlet={selected === item.value ? "true" : undefined}
          >
            {selected === item.value ? children : null}
          </TabsPanel>
        ))}
      </Tabs>
    </section>
  );
}
