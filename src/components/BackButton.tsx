import Link from "next/link";
import { FloatingBack } from "@/components/FloatingBack";

/** Plain label: "Back to Genesis". Labels that already say "Back…" are kept as they are. */
export function backButtonText(label: string): string {
  return /^back\b/i.test(label.trim()) ? label.trim() : `Back to ${label.trim()}`;
}

/**
 * The one prominent way back: a real 44px+ button at the top of the page, clear of the status bar.
 * Also mounts the floating back pill that appears once this button has scrolled out of view on a long page
 * (Barry, Dec 20, 2026).
 */
export function BackButton({
  href,
  label,
  testId = "back-button",
  floating = true,
}: {
  href: string;
  label: string;
  testId?: string;
  floating?: boolean;
}) {
  const text = backButtonText(label);
  return (
    <>
      <Link href={href} className="back-btn" data-testid={testId} data-back-anchor="" aria-label={text}>
        <span aria-hidden="true">←</span> {text}
      </Link>
      {floating ? <FloatingBack href={href} label={text} /> : null}
    </>
  );
}
