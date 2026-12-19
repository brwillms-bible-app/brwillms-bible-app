import type { ReactNode } from "react";
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MAIN_NAV, navSectionForPath } from "@/lib/navSections";

/**
 * Top-bar section links: Home and My Album (Settings is its own button beside them).
 * The Continue tab was removed (audit finding 8): resuming is done by the "Continue <Book> <n>"
 * button on Home and the book hubs. Active state is route-based only (see navSectionForPath).
 */
export function MainNav({ jump }: { jump?: ReactNode } = {}) {
  const pathname = usePathname();
  const active = navSectionForPath(pathname);

  return (
    <nav aria-label="Primary">
      {MAIN_NAV.map((item) => {
        const isActive = active === item.id;
        return (
          <Link
            key={item.id}
            href={item.href}
            data-label={item.label}
            data-nav={item.id}
            className={isActive ? "is-active" : undefined}
            aria-current={isActive ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
      {jump}
    </nav>
  );
}
