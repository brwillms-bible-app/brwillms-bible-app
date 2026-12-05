import Link from "next/link";
import { ChapterNavNote } from "@/components/ChapterNavNote";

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
 */
export function StoryStepNav({
  prev,
  next,
  backHref,
  backLabel,
  finishedLabel,
  ariaLabel,
  testId,
  className,
}: {
  prev?: StoryStepLink;
  next?: StoryStepLink;
  /** Omit when the page already has its one back button at the top. */
  backHref?: string;
  backLabel?: string;
  finishedLabel?: string;
  ariaLabel: string;
  testId?: string;
  className?: string;
}) {
  return (
    <nav className={["story-step-nav", className].filter(Boolean).join(" ")} aria-label={ariaLabel} data-testid={testId}>
      {/* The finished note sits above the row so Previous and Next stay the same height and line up. */}
      {next && finishedLabel ? <ChapterNavNote finishedLabel={finishedLabel} /> : null}
      {prev || next ? (
      <div className={`story-step-row${prev && next ? "" : " is-single"}`}>
        {prev ? (
          <Link href={prev.href} className="story-step-btn story-step-prev" data-testid={prev.testId}>
            ← {prev.label}
          </Link>
        ) : null}
        {next ? (
        <div className="story-step-forward">
            <Link href={next.href} className="story-step-btn story-step-next" data-testid={next.testId}>
              {next.label} →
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
