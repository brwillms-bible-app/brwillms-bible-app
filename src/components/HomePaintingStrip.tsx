"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { homePaintingStrip } from "@/lib/meetJesusRail";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";

/**
 * A visible row of painted scenes on Home, so a new visitor sees the art without expanding "Browse all scenes".
 * These are the seven Meet Jesus scenes (Barry, Dec 21, 2026): once some are finished, the unfinished ones
 * come first so a finished story no longer leads; once all seven are finished the row goes away entirely.
 */
export function HomePaintingStrip() {
  const mj = useMeetJesusHome();
  const all = homePaintingStrip();
  const rowRef = useRef<HTMLUListElement>(null);
  const orderKey = mj.doneIds.join(",");
  // Reordering after hydration can make the browser keep the old first card in view (scroll anchoring);
  // always start the row at its first card, the next unfinished story.
  useEffect(() => {
    if (rowRef.current) rowRef.current.scrollLeft = 0;
  }, [orderKey]);
  if (all.length === 0 || mj.allDone) return null;
  const done = new Set(mj.doneIds);
  const scenes = mj.untouched ? all : [...all.filter((s) => !done.has(s.id)), ...all.filter((s) => done.has(s.id))];
  return (
    <section className="home-paint-strip" aria-labelledby="home-paint-strip-title" data-testid="home-painting-strip">
      <h2 id="home-paint-strip-title" className="home-paint-strip-title">
        Painted scenes
      </h2>
      <ul className="home-paint-strip-row" ref={rowRef}>
        {scenes.map((scene) => (
          <li key={scene.id}>
            <Link href={homeStoryTarget(scene.id)?.href ?? "/scene/" + scene.id + "?from=home"} className="home-paint-strip-card" data-testid={"home-strip-" + scene.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={scene.image}
                srcSet={artSrcSet(scene.image)}
                sizes="(max-width: 640px) 60vw, 240px"
                alt={"Illustration: " + scene.title}
                loading="lazy"
                decoding="async"
              />
              <strong>{scene.title}</strong>
              <span>{scene.passage}</span>
              {done.has(scene.id) ? (
                <span className="home-paint-strip-done" aria-label="Finished">✓</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
