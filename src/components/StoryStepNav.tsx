import Link from "next/link";

export interface StoryStepLink {
  href: string;
  label: string;
  testId?: string;
}

/**
 * Previous and Next on one row, equal size. When only one side exists, the
 * lone button spans the full row evenly (first or last chapter/scene).
 * The quieter Back link sits below, centered.
 * Shared by scene pages and Genesis chapter pages.
 *
 * Each pill stacks a centered arrow, a small Previous/Next eyebrow, then a
 * centered wrapping title, so both arrows stay in the same place when a title
 * wraps. Pills stretch to the taller neighbor instead of shrinking the longer title.
 */
export function StoryStepNav({
  prev,
  next,
  backHref,
  backLabel,
  ariaLabel,
  testId,
  className,
  phoneBack,
}: {
  prev?: StoryStepLink;
  next?: StoryStepLink;
  /** Omit when the page already has its one back button at the top. */
  backHref?: string;
  backLabel?: string;
  ariaLabel: string;
  testId?: string;
  className?: string;
  /** Phone-only back pill shown inside the fixed scene bottom bar (D3). */
  phoneBack?: { href: string; label: string };
}) {
  return (
    <nav className={["story-step-nav", className].filter(Boolean).join(" ")} aria-label={ariaLabel} data-testid={testId}>
      {phoneBack ? (
        <Link href={phoneBack.href} className="story-step-phone-back" data-testid="scene-bottom-back">
          <span aria-hidden="true">←</span> {phoneBack.label}
        </Link>
      ) : null}
      {prev || next ? (
      <div className={`story-step-row${prev && next ? "" : " is-single"}`}>
        {prev ? (
          <Link
            href={prev.href}
            className="story-step-btn story-step-prev"
            data-testid={prev.testId}
            aria-label={`Previous, ${prev.label}`}
          >
            <span className="story-step-arrow" aria-hidden="true">←</span>
            <span className="story-step-eyebrow">Previous</span>
            <span className="story-step-label">{prev.label}</span>
          </Link>
        ) : null}
        {next ? (
        <div className="story-step-forward">
            <Link
              href={next.href}
              className="story-step-btn story-step-next"
              data-testid={next.testId}
              aria-label={`Next, ${next.label}`}
            >
              <span className="story-step-arrow" aria-hidden="true">→</span>
              <span className="story-step-eyebrow">Next</span>
              <span className="story-step-label">{next.label}</span>
            </Link>
        </div>
        ) : null}
      </div>
      ) : null}
      {backHref && backLabel ? (
        <Link href={backHref} className="story-step-back">
          {backLabel}
        </Link>
      ) : null}
    </nav>
  );
}
