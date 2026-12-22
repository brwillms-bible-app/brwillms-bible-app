"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Back button built into the chapter reader's top play bar (Barry, Dec 21, 2026).
 * It copies the page's own prominent Back button (href and label), so it always returns to the exact
 * previous place. While it is mounted the page is marked html[data-playbar-back="on"]: the separate top
 * Back button steps aside (no duplicate) and the floating Back pill stays hidden (nothing covers the text).
 * Pages without a play bar are untouched and keep their top Back and floating Back.
 */
export function ReaderBarBack() {
  const [back, setBack] = useState<{ href: string; label: string } | null>(null);

  useEffect(() => {
    const anchor = document.querySelector<HTMLAnchorElement>("a.back-btn[data-back-anchor]");
    if (!anchor) return;
    const sync = () =>
      setBack({
        href: anchor.getAttribute("href") ?? "/",
        label: anchor.getAttribute("aria-label") || (anchor.textContent ?? "Back").replace(/\s+/g, " ").trim(),
      });
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(anchor, { attributes: true, attributeFilter: ["href", "aria-label"], childList: true, subtree: true });
    document.documentElement.setAttribute("data-playbar-back", "on");
    return () => {
      observer.disconnect();
      document.documentElement.removeAttribute("data-playbar-back");
    };
  }, []);

  if (!back) return null;
  const dest = back.label.replace(/^←\s*/, "").replace(/^back to\s+/i, "");
  return (
    <Link
      href={back.href}
      className="reader-bar-back"
      data-testid="reader-bar-back"
      aria-label={back.label.replace(/^←\s*/, "")}
      title={`Back to ${dest}`}
    >
      <span aria-hidden="true">←</span>
      <span className="reader-bar-back-text">Back</span>
    </Link>
  );
}
