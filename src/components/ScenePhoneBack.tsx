"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Phone-only back pill inside the fixed scene bottom bar: hidden while the prominent top Back button
 * is visible on screen (so scrollY=0 never shows two Back buttons), and revealed once the top Back
 * button has scrolled out of view.
 */
export function ScenePhoneBack({ href, label }: { href: string; label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-back-anchor]"));
    const anchor = anchors.find((a) => a.getClientRects().length > 0) ?? anchors[anchors.length - 1];
    if (!anchor) return;
    if (typeof IntersectionObserver === "undefined") {
      const onScroll = () => setVisible(anchor.getBoundingClientRect().bottom < 0);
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
      className={`story-step-phone-back${visible ? " is-visible" : ""}`}
      data-testid="scene-bottom-back"
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? 0 : -1}
    >
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}
