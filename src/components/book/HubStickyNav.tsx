"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  activeHubSectionId,
  hubActivationLineY,
  hubNavHiddenAfterScroll,
} from "@/lib/hubNavState";

export const HUB_SECTIONS = [
  { id: "story-grid", label: "Scenes" },
  { id: "hub-cast", label: "Cards" },
  { id: "hub-map", label: "Map" },
  { id: "hub-discuss", label: "Notes" },
] as const;

export type HubViewMode = "overview" | "full";

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function jumpToHubSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el instanceof HTMLDetailsElement) el.open = true;
  const details = el.closest("details");
  if (details) details.open = true;
  el.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

/**
 * Genesis hub section chips (desktop) and bottom tabs (narrow).
 * Active section is computed from a fixed activation line on rAF-throttled
 * scroll — never from intersecting-entry batches — so exactly one chip
 * is highlighted. Hide/show uses a min delta and does not collapse layout.
 */
export function HubStickyNav({
  mode,
  onModeChange,
}: {
  mode: HubViewMode;
  onModeChange: (mode: HubViewMode) => void;
}) {
  const [active, setActive] = useState<string>("story-grid");
  const [hidden, setHidden] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const activeRef = useRef(active);
  const hiddenRef = useRef(hidden);
  const lastYRef = useRef(0);
  const lockedRef = useRef<string | null>(null);
  const settleTimer = useRef<number | null>(null);
  const rafRef = useRef<number | 0>(0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);
  useEffect(() => {
    hiddenRef.current = hidden;
  }, [hidden]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    lastYRef.current = window.scrollY;
    const measure = () => {
      rafRef.current = 0;
      const y = window.scrollY;
      const hide = hubNavHiddenAfterScroll({
        y,
        lastY: lastYRef.current,
        hidden: hiddenRef.current,
        reducedMotion: prefersReducedMotion(),
      });
      lastYRef.current = hide.lastY;
      if (hide.hidden !== hiddenRef.current) setHidden(hide.hidden);

      if (lockedRef.current) return;

      const sections: { id: string; top: number }[] = [];
      for (const s of HUB_SECTIONS) {
        const el = document.getElementById(s.id);
        if (el) sections.push({ id: s.id, top: el.getBoundingClientRect().top });
      }
      const next = activeHubSectionId({
        sections,
        lineY: hubActivationLineY(window.innerHeight),
        currentId: activeRef.current,
      });
      if (next && next !== activeRef.current) setActive(next);
    };

    const onScroll = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(measure);
    };
    const onScrollEnd = () => {
      lockedRef.current = null;
      measure();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onScrollEnd);
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onScrollEnd);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
    };
  }, [mode]);

  const goTo = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    setActive(id);
    lockedRef.current = id;
    jumpToHubSection(id);
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
    // scrollend is not everywhere; release the lock once motion settles.
    settleTimer.current = window.setTimeout(() => {
      lockedRef.current = null;
    }, prefersReducedMotion() ? 50 : 600);
  };

  return (
    <>
      <div
        className={`hub-sticky-nav${hidden ? " is-hidden" : ""}`}
        data-testid="hub-sticky-nav"
      >
        <div
          className="hub-view-toggle"
          role="group"
          aria-label="Hub layout"
          data-testid="hub-view-toggle"
        >
          <button
            type="button"
            className={mode === "overview" ? "is-active" : ""}
            aria-pressed={mode === "overview"}
            onClick={() => onModeChange("overview")}
          >
            Overview
          </button>
          <button
            type="button"
            className={mode === "full" ? "is-active" : ""}
            aria-pressed={mode === "full"}
            onClick={() => onModeChange("full")}
          >
            Full
          </button>
        </div>
        <nav
          className="hub-section-chips hub-section-chips-desktop"
          aria-label="Book sections"
          aria-hidden={narrow ? true : undefined}
        >
          {HUB_SECTIONS.map((section) => {
            const activeChip = active === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                className={`hub-section-chip${activeChip ? " is-active" : ""}`}
                aria-current={!narrow && activeChip ? "true" : undefined}
                onClick={goTo(section.id)}
              >
                {section.label}
              </a>
            );
          })}
        </nav>
      </div>
      <nav
        className="hub-bottom-tabs"
        aria-label="Book sections"
        data-testid="hub-bottom-tabs"
        aria-hidden={narrow ? undefined : true}
      >
        {HUB_SECTIONS.map((section) => {
          const activeTab = active === section.id;
          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              className={`hub-bottom-tab${activeTab ? " is-active" : ""}`}
              aria-current={narrow && activeTab ? "true" : undefined}
              onClick={goTo(section.id)}
            >
              {section.label}
            </a>
          );
        })}
      </nav>
    </>
  );
}
