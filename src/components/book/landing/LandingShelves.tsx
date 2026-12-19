"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { readShelfShowAll, writeShelfShowAll, type ShelfKind } from "@/lib/shelfShowAll";
import type { PersonRow } from "@/lib/personProfile";
import type { LandingScene } from "./LandingChecklist";

/**
 * Expand/collapse state for one shelf. Starts collapsed on the server and on the first client render (no hydration mismatch),
 * then restores the state saved for this session after mount. Every change is saved back for this session.
 */
function useShelfShowAll(shelf: ShelfKind, slug: string) {
  const [showAll, setShowAll] = useState(false);
  useEffect(() => {
    setShowAll(readShelfShowAll(shelf, slug));
  }, [shelf, slug]);
  const toggle = () =>
    setShowAll((prev) => {
      writeShelfShowAll(shelf, slug, !prev);
      return !prev;
    });
  return [showAll, toggle] as const;
}

const SCENE_SHELF = 7; // one row of eight: seven scenes and a "Show all" tile
const SCENE_MIN = 4;
const PEOPLE_COLUMNS = 14; // one line: thirteen faces and a "+N more" tile

/**
 * Ultra-wide only: one row of scenes with a "Show all" tile as the last card.
 * Scenes that already stand for a chapter (the chapter cards show them) come last, so the same painting is not shown twice in one screen.
 * A book with no paintings gets text cards instead of empty art boxes.
 */
export function ScenesShelf({ slug, scenes, chapterSceneIds, all }: { slug: string; scenes: LandingScene[]; chapterSceneIds: readonly string[]; all: ReactNode }) {
  const [showAll, toggle] = useShelfShowAll("scenes", slug);
  const painted = scenes.filter((s) => s.thumbnail);
  const used = new Set(chapterSceneIds);
  let tiles: LandingScene[];
  if (painted.length > 0) {
    const fresh = painted.filter((s) => !used.has(s.id));
    tiles = fresh.slice(0, SCENE_SHELF);
    if (tiles.length < SCENE_MIN) tiles = [...tiles, ...painted.filter((s) => used.has(s.id))].slice(0, Math.min(SCENE_MIN, painted.length));
  } else {
    tiles = scenes.slice(0, SCENE_SHELF);
  }
  const textOnly = painted.length === 0;
  const canExpand = scenes.length > tiles.length;
  if (scenes.length === 0 || (showAll && canExpand)) {
    return (
      <div className="landing-shelf-expanded" data-testid="landing-shelf-scenes-expanded">
        {all}
        {canExpand ? (
          <button type="button" className="landing-shelf-fewer" aria-expanded="true" onClick={toggle} data-testid="landing-shelf-scenes-fewer">
            Show fewer
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <ul className={`landing-shelf-scenes${textOnly ? " is-text" : ""}`} data-testid="landing-shelf-scenes">
      {tiles.map((s) => (
        <li key={s.id}>
          <Link href={`/scene/${s.id}`} className={`landing-shelf-scene${s.thumbnail ? "" : " is-text"}`} data-testid={`landing-scene-${s.id}`}>
            {s.thumbnail ? (
              <span className="landing-shelf-art">
                <Image src={s.thumbnail} alt="" fill sizes="320px" quality={55} />
              </span>
            ) : null}
            <span className="landing-shelf-title">{s.title}</span>
            <span className="landing-shelf-ref">{s.reference}</span>
          </Link>
        </li>
      ))}
      {scenes.length > tiles.length ? (
        <li>
          <button type="button" className="landing-shelf-all" aria-expanded="false" onClick={toggle} data-testid="landing-shelf-scenes-all">
            <span className="landing-shelf-all-count">+{scenes.length - tiles.length}</span>
            <span>Show all {scenes.length} scenes</span>
          </button>
        </li>
      ) : null}
    </ul>
  );
}

/** Ultra-wide only: one line of portraits with names, the last tile "+N more" for the full cast list. */
export function PeopleStrip({ slug, rows, all }: { slug: string; rows: PersonRow[]; all: ReactNode }) {
  const [showAll, toggle] = useShelfShowAll("people", slug);
  const ordered = [...rows.filter((r) => r.portrait), ...rows.filter((r) => !r.portrait)];
  const more = ordered.length > PEOPLE_COLUMNS;
  if (showAll && more) {
    return (
      <div className="landing-shelf-expanded" data-testid="landing-shelf-people-expanded">
        {all}
        <button type="button" className="landing-shelf-fewer" aria-expanded="true" onClick={toggle} data-testid="landing-shelf-people-fewer">
          Show fewer
        </button>
      </div>
    );
  }
  const faces = more ? ordered.slice(0, PEOPLE_COLUMNS - 1) : ordered;
  return (
    <ul className="landing-shelf-people" data-testid="landing-shelf-people">
      {faces.map((r) => (
        <li key={r.person.id}>
          <Link href={r.href} className="landing-shelf-person" title={`${r.person.name}: ${r.person.role}`} data-testid={`landing-person-link-${r.person.id}`}>
            {r.portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.portrait.src} srcSet={artSrcSet(r.portrait.src)} sizes="160px" alt="" loading="lazy" decoding="async" style={{ objectPosition: r.portrait.objectPosition }} />
            ) : (
              <span className="landing-shelf-monogram" aria-hidden="true">{r.initial}</span>
            )}
            <span className="landing-shelf-title">{r.person.name}</span>
          </Link>
        </li>
      ))}
      {more ? (
        <li>
          <button type="button" className="landing-shelf-person landing-shelf-more-person" aria-expanded="false" onClick={toggle} data-testid="landing-shelf-people-all">
            <span className="landing-shelf-monogram">+{ordered.length - faces.length}</span>
            <span className="landing-shelf-title">more</span>
          </button>
        </li>
      ) : null}
    </ul>
  );
}
