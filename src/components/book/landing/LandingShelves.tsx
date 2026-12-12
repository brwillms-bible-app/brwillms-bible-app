"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { PersonRow } from "@/lib/personProfile";
import type { LandingScene } from "./LandingChecklist";

const SCENE_SHELF = 7; // one row of eight: seven scenes and a "Show all" tile
const SCENE_MIN = 4;
const PEOPLE_COLUMNS = 14; // one line: thirteen faces and a "+N more" tile

/**
 * Ultra-wide only: one row of scenes with a "Show all" tile as the last card.
 * Scenes that already stand for a chapter (the chapter cards show them) come last, so the same painting is not shown twice in one screen.
 * A book with no paintings gets text cards instead of empty art boxes.
 */
export function ScenesShelf({ scenes, chapterSceneIds, all }: { scenes: LandingScene[]; chapterSceneIds: readonly string[]; all: ReactNode }) {
  const [showAll, setShowAll] = useState(false);
  if (scenes.length === 0 || showAll) return <>{all}</>;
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
          <button type="button" className="landing-shelf-all" onClick={() => setShowAll(true)} data-testid="landing-shelf-scenes-all">
            <span className="landing-shelf-all-count">+{scenes.length - tiles.length}</span>
            <span>Show all {scenes.length} scenes</span>
          </button>
        </li>
      ) : null}
    </ul>
  );
}

/** Ultra-wide only: one line of portraits with names, the last tile "+N more" for the full cast list. */
export function PeopleStrip({ rows, all }: { rows: PersonRow[]; all: ReactNode }) {
  const [showAll, setShowAll] = useState(false);
  if (showAll) return <>{all}</>;
  const ordered = [...rows.filter((r) => r.portrait), ...rows.filter((r) => !r.portrait)];
  const more = ordered.length > PEOPLE_COLUMNS;
  const faces = more ? ordered.slice(0, PEOPLE_COLUMNS - 1) : ordered;
  return (
    <ul className="landing-shelf-people" data-testid="landing-shelf-people">
      {faces.map((r) => (
        <li key={r.person.id}>
          <Link href={r.href} className="landing-shelf-person" title={`${r.person.name}: ${r.person.role}`} data-testid={`landing-person-link-${r.person.id}`}>
            {r.portrait ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.portrait.src} alt="" loading="lazy" style={{ objectPosition: r.portrait.objectPosition }} />
            ) : (
              <span className="landing-shelf-monogram" aria-hidden="true">{r.initial}</span>
            )}
            <span className="landing-shelf-title">{r.person.name}</span>
          </Link>
        </li>
      ))}
      {more ? (
        <li>
          <button type="button" className="landing-shelf-person landing-shelf-more-person" onClick={() => setShowAll(true)} data-testid="landing-shelf-people-all">
            <span className="landing-shelf-monogram">+{ordered.length - faces.length}</span>
            <span className="landing-shelf-title">more</span>
          </button>
        </li>
      ) : null}
    </ul>
  );
}
