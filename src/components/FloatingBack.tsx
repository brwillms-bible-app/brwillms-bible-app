"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Floating back pill for long scrolling pages (Barry, Dec 20, 2026): hidden while the prominent top Back
 * button is on screen, shown once it scrolls away. Sits at the bottom-left, lifted above the fixed bottom
 * bars (chapter Previous/Next, book hub tabs, plan "Done") and never over the bottom-right audio control.
 */
export function FloatingBack({ href, label }: { href: string; label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-back-anchor]"));
    // Watch the Back button that is actually shown: pages with separate phone (<1200px) and wide layouts
    // render two, and the hidden one never intersects, so the floating pill would never appear.
    const anchor = anchors.find((a) => a.getClientRects().length > 0) ?? anchors[anchors.length - 1];
    if (!anchor) return;
    if (typeof IntersectionObserver === "undefined") {
      const onScroll = () => setVisible(anchor.getBoundingClientRect().bottom < 0 && window.scrollY > 480);
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      return () => window.removeEventListener("scroll", onScroll);
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom < 0),
      { threshold: 0 },
    );
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [href]);

  return (
    <Link
      href={href}
      className={`floating-back${visible ? " is-visible" : ""}`}
      data-testid="floating-back"
      aria-label={label}
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? 0 : -1}
    >
      <span aria-hidden="true">←</span>
      <span className="floating-back-label">{label}</span>
    </Link>
  );
}
