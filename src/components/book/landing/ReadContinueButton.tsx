"use client";

import Link from "next/link";
import { bookContinueTarget, readButton } from "@/lib/bookLanding";
import { useLandingProgress } from "./useLandingProgress";

/** The one big primary button: "Read <Book>" → chapter 1, or "Continue in <Book> N" at the saved place. */
export function ReadContinueButton({ slug, bookName }: { slug: string; bookName: string }) {
  const { last } = useLandingProgress(slug);
  const button = readButton(slug, bookName, bookContinueTarget(slug, last));
  return (
    <div className="landing-read">
      <Link href={button.href} className="landing-read-btn" data-testid="landing-read" data-kind={button.kind}>
        {button.label}
      </Link>
      {button.kind === "read" ? (
        <p className="landing-read-note" data-testid="landing-read-note">
          Becomes Continue once you’re partway through.
        </p>
      ) : null}
    </div>
  );
}
