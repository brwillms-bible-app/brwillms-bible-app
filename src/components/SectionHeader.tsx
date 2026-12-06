import type { ReactNode } from "react";
import { BookSwitcherTrigger } from "@/components/book/BookSwitcher";

export type SectionHeaderProps = {
  title: ReactNode;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  lede?: ReactNode;
  actions?: ReactNode;
  /** Large centered wordmark, used only on Home. */
  variant?: "brand" | "page";
  as?: "header" | "section" | "div";
  className?: string;
  titleClassName?: string;
  subtitleClassName?: string;
  ledeClassName?: string;
  titleId?: string;
  testId?: string;
  /** Name of the book this page is about: makes the title a button that opens the book switcher. */
  bookSwitcher?: string;
  children?: ReactNode;
};

/**
 * Shared page heading: optional teal eyebrow, display-serif title,
 * optional italic subtitle, optional lede, optional actions.
 * Home uses variant="brand" for the Emmaus wordmark.
 */
export function SectionHeader({
  title,
  eyebrow,
  subtitle,
  lede,
  actions,
  variant = "page",
  as: Tag = "header",
  className,
  titleClassName,
  subtitleClassName,
  ledeClassName,
  titleId,
  testId,
  bookSwitcher,
  children,
}: SectionHeaderProps) {
  const titleClasses = [
    "section-header-title",
    variant === "brand" ? "hero-brand" : "",
    titleClassName,
  ]
    .filter(Boolean)
    .join(" ");
  const subtitleClasses = [
    "section-header-subtitle",
    variant === "brand" ? "hero-tagline" : "",
    subtitleClassName,
  ]
    .filter(Boolean)
    .join(" ");
  const ledeClasses = [
    "section-header-lede",
    variant === "brand" ? "hero-explore" : "",
    ledeClassName,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Tag
      className={["section-header", variant === "brand" ? "is-brand hero" : "is-page", className]
        .filter(Boolean)
        .join(" ")}
      data-testid={testId}
    >
      <div className="section-header-bar">
        <div className="section-header-copy">
          {eyebrow ? <p className="section-header-eyebrow">{eyebrow}</p> : null}
          <h1 id={titleId} className={titleClasses}>
            {bookSwitcher ? (
              <BookSwitcherTrigger bookName={bookSwitcher} className="book-switch-title" testId="book-switcher-title">
                {title}
              </BookSwitcherTrigger>
            ) : (
              title
            )}
          </h1>
          {subtitle ? <p className={subtitleClasses}>{subtitle}</p> : null}
          {lede ? <p className={ledeClasses}>{lede}</p> : null}
        </div>
        {actions ? <div className="section-header-actions">{actions}</div> : null}
      </div>
      {children}
    </Tag>
  );
}
