"use client";

import Link from "next/link";
import { useState } from "react";

export interface PersonSceneItem {
  id: string;
  title: string;
  reference: string;
  built: boolean;
  href: string;
}

export const PERSON_SCENES_VISIBLE = 8;
/** Up to this many hidden scenes are shown inline instead of behind a toggle. */
export const PERSON_SCENES_INLINE_OVERFLOW = 2;

export function moreScenesLabel(count: number): string {
  return `Show ${count} more ${count === 1 ? "scene" : "scenes"}`;
}

/**
 * "Scenes with <person>" as ONE continuous list (Barry, Dec 20, 2026: "Show 1 more scenes" split the list
 * and hid a single scene). A toggle only appears when more than 2 scenes would be hidden; expanding appends
 * the rest into the same list, and "Show fewer scenes" sits at the bottom.
 */
export function PersonScenesList({
  scenes,
  visibleCount = PERSON_SCENES_VISIBLE,
}: {
  scenes: PersonSceneItem[];
  visibleCount?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const overflow = Math.max(0, scenes.length - visibleCount);
  const collapsible = overflow > PERSON_SCENES_INLINE_OVERFLOW;
  const shown = collapsible && !expanded ? scenes.slice(0, visibleCount) : scenes;
  return (
    <>
      <ul className="person-scenes" data-testid="person-scenes-list" data-expanded={collapsible ? String(expanded) : undefined}>
        {shown.map((s) => (
          <li key={s.id}>
            {s.built ? (
              <Link href={s.href} className="person-scene-link" data-testid={`person-scene-${s.id}`}>
                <span className="person-scene-title">{s.title}</span>
                <span className="person-scene-ref">{s.reference}</span>
              </Link>
            ) : (
              <span className="person-scene-link is-soon" data-testid={`person-scene-${s.id}`}>
                <span className="person-scene-title">{s.title}</span>
                <span className="person-scene-ref">{s.reference} · coming soon</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      {collapsible ? (
        <button
          type="button"
          className="person-more-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          data-testid="person-scenes-toggle"
        >
          {expanded ? "Show fewer scenes" : moreScenesLabel(overflow)}
        </button>
      ) : null}
    </>
  );
}
