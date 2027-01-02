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
    let observer: IntersectionObserver | null = null;
    let scrollHandler: (() => void) | null = null;

    const bind = () => {
      observer?.disconnect();
      observer = null;
      if (scrollHandler) {
        window.removeEventListener("scroll", scrollHandler);
        scrollHandler = null;
      }
      const anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-back-anchor]"));
      const anchor = anchors.find((a) => a.getClientRects().length > 0) ?? anchors[anchors.length - 1];
      if (!anchor) {
        setVisible(false);
        return;
      }
      if (typeof IntersectionObserver === "undefined") {
        scrollHandler = () => setVisible(anchor.getBoundingClientRect().bottom < 0 && window.scrollY > 480);
        window.addEventListener("scroll", scrollHandler, { passive: true });
        scrollHandler();
        return;
      }
      observer = new IntersectionObserver(
        ([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom < 0),
        { threshold: 0 },
      );
      observer.observe(anchor);
    };

    bind();
    window.addEventListener("resize", bind, { passive: true });
    return () => {
      window.removeEventListener("resize", bind);
      observer?.disconnect();
      if (scrollHandler) window.removeEventListener("scroll", scrollHandler);
    };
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
