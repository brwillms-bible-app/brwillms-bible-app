import Link from "next/link";

/** The one way back to a book (or Home): a real 44px+ button, clear of the status bar. */
export function BackButton({ href, label, testId = "back-button" }: { href: string; label: string; testId?: string }) {
  return (
    <Link href={href} className="back-btn" data-testid={testId} aria-label={`Back to ${label}`}>
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}
