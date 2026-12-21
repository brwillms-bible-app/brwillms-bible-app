import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { homePaintingStrip } from "@/lib/meetJesusRail";

/** A visible row of painted scenes on Home, so a new visitor sees the art without expanding "Browse all scenes". */
export function HomePaintingStrip() {
  const scenes = homePaintingStrip();
  if (scenes.length === 0) return null;
  return (
    <section className="home-paint-strip" aria-labelledby="home-paint-strip-title" data-testid="home-painting-strip">
      <h2 id="home-paint-strip-title" className="home-paint-strip-title">
        Painted scenes
      </h2>
      <ul className="home-paint-strip-row">
        {scenes.map((scene) => (
          <li key={scene.id}>
            <Link href={"/scene/" + scene.id + "?from=%2F"} className="home-paint-strip-card" data-testid={"home-strip-" + scene.id}>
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
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
