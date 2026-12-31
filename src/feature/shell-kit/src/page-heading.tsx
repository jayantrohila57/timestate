import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Shared icon/title/description identity for route sections and modal pages. */
export function PageHeading({
  title,
  description,
  icon: Icon,
  actions,
  headingLevel = 1,
  titleSlot,
  className,
}: {
  title: string;
  description?: string | undefined;
  icon?: LucideIcon | undefined;
  actions?: ReactNode;
  headingLevel?: 1 | 2;
  titleSlot?: string | undefined;
  className?: string | undefined;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <header className={`app-section-heading ${className ?? ""}`} data-slot="page-heading">
      <div className="app-section-heading-identity">
        {Icon && (
          <span
            aria-hidden="true"
            className="app-section-heading-icon"
            data-slot="page-heading-icon"
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
        )}
        <div className="app-section-heading-text">
          <Heading data-slot={titleSlot}>{title}</Heading>
          {description && <p>{description}</p>}
        </div>
      </div>
      {actions && <div className="app-section-heading-actions">{actions}</div>}
    </header>
  );
}
