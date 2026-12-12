"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { PersonRow } from "@/lib/personProfile";
import type { LandingScene } from "./LandingChecklist";

const SCENE_SHELF = 16; // two rows of eight
const PEOPLE_SHELF = 14;

/** Ultra-wide only (Direction B): the first two rows of scene paintings, with a button for the full list. */
export function ScenesShelf({ scenes, all }: { scenes: LandingScene[]; all: ReactNode }) {
  const [showAll, setShowAll] = useState(false);
  const shelf = scenes.slice(0, SCENE_SHELF);
  if (shelf.length === 0 || showAll) return <>{all}</>;
  const rest = scenes.length - shelf.length;
  return (
    <>
      <ul className="landing-shelf-scenes" data-testid="landing-shelf-scenes">
        {shelf.map((s) => (
          <li key={s.id}>
            <Link href={`/scene/${s.id}`} className="landing-shelf-scene" data-testid={`landing-scene-${s.id}`}>
              {s.thumbnail ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.thumbnail} alt="" loading="lazy" />
              ) : (
                <span className="landing-shelf-coming">Art coming</span>
              )}
              <span className="landing-shelf-title">{s.title}</span>
              <span className="landing-shelf-ref">{s.reference}</span>
            </Link>
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <button type="button" className="landing-shelf-more" onClick={() => setShowAll(true)} data-testid="landing-shelf-scenes-all">
          Show all {scenes.length} scenes
        </button>
      ) : null}
    </>
  );
}

/** Ultra-wide only (Direction B): one strip of portraits with names, with a button for the full cast list. */
export function PeopleStrip({ rows, all }: { rows: PersonRow[]; all: ReactNode }) {
  const [showAll, setShowAll] = useState(false);
  const faces = [...rows.filter((r) => r.portrait), ...rows.filter((r) => !r.portrait)].slice(0, PEOPLE_SHELF);
  if (showAll) return <>{all}</>;
  const rest = rows.length - faces.length;
  return (
    <>
      <ul className="landing-shelf-people" data-testid="landing-shelf-people">
        {faces.map((r) => (
          <li key={r.person.id}>
            <Link href={r.href} className="landing-shelf-person" data-testid={`landing-person-link-${r.person.id}`}>
              {r.portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.portrait.src} alt="" loading="lazy" style={{ objectPosition: r.portrait.objectPosition }} />
              ) : (
                <span className="landing-shelf-monogram" aria-hidden="true">{r.initial}</span>
              )}
              <span className="landing-shelf-title">{r.person.name}</span>
              <span className="landing-shelf-ref">{r.person.role}</span>
            </Link>
          </li>
        ))}
      </ul>
      {rest > 0 ? (
        <button type="button" className="landing-shelf-more" onClick={() => setShowAll(true)} data-testid="landing-shelf-people-all">
          Show all {rows.length} people
        </button>
      ) : null}
    </>
  );
}
