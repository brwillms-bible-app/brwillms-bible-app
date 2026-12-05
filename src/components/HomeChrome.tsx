"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect } from "react";

/** On the home page only, mark the document so the small header wordmark can be hidden. */
export function HomeChrome() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-home", pathname === "/");
  }, [pathname]);
  return null;
}
