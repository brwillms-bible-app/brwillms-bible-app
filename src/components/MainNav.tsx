"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MAIN_NAV, navSectionForPath } from "@/lib/navSections";
import { continueTabHref, LAST_SCENE_EVENT } from "@/lib/continueProgress";
import { FOCUS_BOOK_EVENT, RECENT_BOOKS_EVENT } from "@/lib/recentBooks";
import { READING_PLAN_EVENT } from "@/lib/readingPlans";

/** Top-bar section links. Active state is route-based only — never scroll-driven. */
export function MainNav() {
  const pathname = usePathname();
  const active = navSectionForPath(pathname);
  const [journeyHref, setJourneyHref] = useState("/book/genesis");

  useEffect(() => {
    const sync = () => setJourneyHref(continueTabHref());
    sync();
    window.addEventListener(LAST_SCENE_EVENT, sync);
    window.addEventListener(RECENT_BOOKS_EVENT, sync);
    window.addEventListener(FOCUS_BOOK_EVENT, sync);
    window.addEventListener(READING_PLAN_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LAST_SCENE_EVENT, sync);
      window.removeEventListener(RECENT_BOOKS_EVENT, sync);
      window.removeEventListener(FOCUS_BOOK_EVENT, sync);
      window.removeEventListener(READING_PLAN_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [pathname]);

  return (
    <nav aria-label="Primary">
      {MAIN_NAV.map((item) => {
        const href = item.id === "journey" ? journeyHref : item.href;
        const isActive = active === item.id;
        return (
          <Link
            key={item.id}
            href={href}
            data-label={item.label}
            data-nav={item.id}
            className={isActive ? "is-active" : undefined}
            aria-current={isActive ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
