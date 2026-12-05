"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

export const BROWSE_SCENES_HASH = "browse-scenes";

function hashIsBrowse(): boolean {
  return typeof window !== "undefined" && window.location.hash.replace(/^#/, "") === BROWSE_SCENES_HASH;
}

function isBrowseLink(target: EventTarget | null): boolean {
  return Boolean((target as HTMLElement | null)?.closest?.('a[href*="#browse-scenes"]'));
}

/** Open the catalog on the first tap, without waiting for the hash to land. */
export function openBrowseScenesList(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("pba:open-browse-scenes"));
}

export function BrowseAllScenes({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  useEffect(() => {
    const apply = () => {
      if (hashIsBrowse()) setOpen(true);
    };
    const reveal = () => {
      setOpen(true);
      window.requestAnimationFrame(() => {
        document.getElementById(BROWSE_SCENES_HASH)?.scrollIntoView({ block: "start", behavior: "smooth" });
      });
    };
    const onClick = (event: MouseEvent) => {
      if (isBrowseLink(event.target)) reveal();
    };
    apply();
    window.addEventListener("hashchange", apply);
    window.addEventListener("popstate", apply);
    window.addEventListener("pba:open-browse-scenes", reveal);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", apply);
      window.removeEventListener("popstate", apply);
      window.removeEventListener("pba:open-browse-scenes", reveal);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div id={BROWSE_SCENES_HASH} className="browse-all-scenes" data-testid="browse-all-scenes-wrap">
      <button
        type="button"
        className="hub-btn secondary browse-all-scenes-toggle"
        aria-expanded={open}
        aria-controls={bodyId}
        data-testid="browse-all-scenes"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Hide all scenes" : "Browse all scenes"}
      </button>
      <div id={bodyId} hidden={!open} data-testid="home-catalog-collapsed">
        {children}
      </div>
    </div>
  );
}
