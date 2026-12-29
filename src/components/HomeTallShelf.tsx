"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { artSrcSet } from "@/lib/artSrcSet";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { homePaintingStrip, MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { choosePlan } from "@/lib/readingPlans";
import { RECENT_BOOKS_EVENT, readRecentBooks } from "@/lib/recentBooks";
import { FAVORITES_EVENT, readFavorites } from "@/lib/favorites";
import { readLastScene } from "@/lib/continueProgress";
import { BOOKS } from "@/lib/bible/books";
import { getRawBookIndex } from "@/lib/books";
import { chapterArtMap } from "@/lib/chapterArt";
import type { ReactNode } from "react";
import type { HomeWideView } from "@/components/HomeWideStates";

/**
 * Tall rotated monitors (wide tier, portrait, e.g. 1200x1920 or 1440x2560): the Home cards end well above
 * the bottom. This shelf fills that space with real, mode-relevant content: the seven Meet Jesus paintings,
 * plus two side-by-side cards chosen so nothing already on the page is repeated.
 * Hidden by CSS everywhere except tall portrait wide screens.
 */

const PLANS = [
  { id: "gospels-in-30-days", name: "The Gospels", meta: "30 days · 10 min/day" },
  { id: "psalms-of-comfort", name: "Psalms of Comfort", meta: "14 days · 5 min/day" },
  { id: "start-with-john", name: "Start with John", meta: "One chapter a day" },
];

const FALLBACK_RECENTS = [
  { id: "john", chapter: 2 },
  { id: "psalms", chapter: 23 },
  { id: "genesis", chapter: 1 },
  { id: "romans", chapter: 8 },
];

function bookDisplay(id: string): string {
  const found = BOOKS.find((b) => b.name.toLowerCase().replace(/\s+/g, "-") === id || (id === "psalms" && b.name === "Psalm"));
  return found ? (found.name === "Psalm" ? "Psalms" : found.name) : id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function useRecentsAndSaved() {
  const [recents, setRecents] = useState<{ id: string; chapter: number }[]>([]);
  const [saved, setSaved] = useState<{ ref: string; count: number } | null>(null);
  useEffect(() => {
    const sync = () => {
      const last = readLastScene();
      const lastHref = typeof last?.href === "string" ? last.href : "";
      setRecents(
        readRecentBooks().slice(0, 6).map((r) => {
          const m = new RegExp("^/book/" + r.id + "/(\\d+)").exec(lastHref);
          return { id: r.id, chapter: m ? Number(m[1]) : 1 };
        }),
      );
      const favs = readFavorites();
      setSaved(favs[0] ? { ref: favs[0].ref, count: favs.length } : null);
    };
    sync();
    const events = [RECENT_BOOKS_EVENT, FAVORITES_EVENT, "storage", "pageshow"];
    events.forEach((n) => window.addEventListener(n, sync));
    return () => events.forEach((n) => window.removeEventListener(n, sync));
  }, []);
  return { recents, saved };
}

function chapterImage(id: string, chapter: number): string | null {
  const scenes = getRawBookIndex(id)?.scenes ?? [];
  const map = chapterArtMap(scenes);
  const exact = map.get(chapter);
  if (exact) return exact.thumbnail;
  let best: { d: number; img: string } | null = null;
  for (const [n, art] of map) {
    const d = Math.abs(n - chapter);
    if (!best || d < best.d) best = { d, img: art.thumbnail };
  }
  return best?.img ?? scenes.find((sc) => sc.thumbnail)?.thumbnail ?? null;
}

function RecentBooks({ recents }: { recents: { id: string; chapter: number }[] }) {
  const chips = [...recents];
  for (const f of FALLBACK_RECENTS) {
    if (chips.length >= 4) break;
    if (!chips.some((c) => c.id === f.id)) chips.push(f);
  }
  chips.splice(4);
  return (
    <div className="hts-books">
      {chips.map((c) => {
        const img = chapterImage(c.id, c.chapter);
        return (
          <Link key={c.id} href={"/book/" + c.id + "/" + c.chapter + "?from=home"} className="hts-book">
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} srcSet={artSrcSet(img)} sizes="240px" alt="" loading="lazy" decoding="async" />
            ) : <span className="hts-book-blank" aria-hidden="true" />}
            <strong>{bookDisplay(c.id)}</strong>
            <span>Chapter {c.chapter}</span>
          </Link>
        );
      })}
    </div>
  );
}

function PlansList() {
  return (
    <div className="hts-plans">
      {PLANS.map((p) => (
        <div className="hw-plan" key={p.id}>
          <div>
            <p className="hw-plan-name">{p.name}</p>
            <p className="hw-plan-meta">{p.meta}</p>
          </div>
          <Link href={"/plans/" + p.id} className="hw-small-btn" onClick={() => choosePlan(p.id)}>Start</Link>
        </div>
      ))}
    </div>
  );
}

function MeetJesusList({ view }: { view: HomeWideView }) {
  const done = new Set(view.doneIds);
  return (
    <ol className="hts-stories">
      {MEET_JESUS_STEPS.map((s, i) => {
        const isDone = view.state === "finished" || done.has(s.id);
        const isNext = view.state !== "finished" && s.id === view.currentStoryId;
        return (
          <li key={s.id}>
            <Link href={homeStoryTarget(s.id)?.href ?? "/scene/" + s.id + "?from=home"} className={"hts-story" + (isNext ? " is-next" : "")}>
              <span className="hts-story-num" aria-hidden="true">{isDone ? "✓" : i + 1}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} srcSet={artSrcSet(s.image)} sizes="120px" alt="" loading="lazy" decoding="async" />
              <span className="hts-story-text">
                <strong>{s.title}</strong>
                <span>{s.passage}</span>
              </span>
              <span className="hts-story-state">{isDone ? "Finished" : isNext ? "Up next" : ""}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function HomeTallShelf({ view }: { view: HomeWideView }) {
  const { recents, saved } = useRecentsAndSaved();
  const scenes = homePaintingStrip();
  const done = new Set(view.doneIds);
  const finishedAll = view.state === "finished";

  let left: ReactNode;
  let right: ReactNode;
  if (view.state === "plan") {
    const pct = view.total ? Math.round((view.completedCount / view.total) * 100) : 0;
    left = (
      <section className="b3-home-card hts-card" aria-label="Your plan progress" data-testid="home-tall-plan">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Your Plan Progress</h2>
          <Link href={"/plans/" + (view.planId ?? "") + "?from=home"} className="hw-link">View plan →</Link>
        </div>
        <p className="hts-big">{view.planTitle}</p>
        <p className="hts-meta">Day {view.dayNumber ?? 1} of {view.total} · {view.completedCount} of {view.total} days finished</p>
        <div className="hts-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={view.planTitle + " progress"}>
          <span style={{ width: pct + "%" }} />
        </div>
        <Link href={view.continueHref} className="hw-cta hts-cta">Continue · {view.continueMeta.split(" · ").slice(1).join(" · ") || "today's reading"}</Link>
      </section>
    );
    right = (
      <section className="b3-home-card hts-card" aria-label="Recent books and My Album">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Recent Books</h2>
          <span className="hw-band-note">Jump right back in</span>
        </div>
        <RecentBooks recents={recents} />
        <div className="hw-band-head hts-subhead">
          <h2 className="hw-band-title">Saved in My Album</h2>
          <Link href="/collection?from=home" className="hw-link">View all {saved ? saved.count + " " : ""}saved →</Link>
        </div>
        <p className="hts-meta">{saved ? saved.ref + (saved.count > 1 ? " · +" + (saved.count - 1) + " more saved" : "") : "Verses you save appear here."}</p>
      </section>
    );
  } else if (view.state === "new") {
    left = (
      <section className="b3-home-card hts-card" aria-label="Recent books">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Recent Books</h2>
          <span className="hw-band-note">Jump right back in</span>
        </div>
        <RecentBooks recents={recents} />
        <p className="hts-meta hts-hint">{recents.length ? "Pick up where you left off." : "Books you open will appear here. These are good places to start."}</p>
      </section>
    );
    right = (
      <section className="b3-home-card hts-card" aria-label="Saved in My Album">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Saved in My Album</h2>
          <Link href="/collection?from=home" className="hw-link">View all {saved ? saved.count + " " : ""}saved →</Link>
        </div>
        <p className="hts-big hts-album">{saved ? saved.ref : "Your saved verses"}</p>
        <p className="hts-meta">{saved ? (saved.count > 1 ? "+" + (saved.count - 1) + " more saved" : "Saved verse") : "Tap Save to favorites on any verse, and it will be kept here."}</p>
      </section>
    );
  } else {
    left = (
      <section className="b3-home-card hts-card hts-card-stories" aria-label="Meet Jesus stories">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Meet Jesus · 7 Stories</h2>
          <span className="hw-band-note">{finishedAll ? "7 of 7 finished" : view.doneCount + " of 7 finished"}</span>
        </div>
        <MeetJesusList view={view} />
      </section>
    );
    right = (
      <section className="b3-home-card hts-card" aria-label="Reading plans">
        <div className="hw-band-head">
          <h2 className="hw-band-title">{finishedAll ? "Choose Your Next Plan" : "Reading Plans"}</h2>
          <Link href="/plans" className="hw-link">See all plans →</Link>
        </div>
        <PlansList />
        <div className="hw-band-head hts-subhead">
          <h2 className="hw-band-title">Explore</h2>
        </div>
        <div className="hts-explore">
          <Link href="/maps?from=home" className="hts-explore-link">Maps</Link>
          <Link href="/timeline?from=home" className="hts-explore-link">Timeline</Link>
          <Link href="/quizzes?from=home" className="hts-explore-link">Quizzes</Link>
          <Link href="/topics?from=home" className="hts-explore-link">Subject Guide</Link>
        </div>
      </section>
    );
  }

  return (
    <div className="home-tall-shelf" data-testid="home-tall-shelf" data-reader-state={view.state}>
      <section className="b3-home-card hts-gallery" aria-labelledby="hts-gallery-title">
        <div className="hw-band-head">
          <h2 id="hts-gallery-title" className="hw-band-title">Painted Scenes · Meet Jesus</h2>
          <Link href="/meet-jesus?from=home" className="hw-link">All 7 scenes →</Link>
        </div>
        <ul className="hts-gallery-grid">
          {scenes.map((s) => {
            const isDone = finishedAll || done.has(s.id);
            return (
              <li key={s.id}>
                <Link href={homeStoryTarget(s.id)?.href ?? "/scene/" + s.id + "?from=home"} className="hts-paint" data-testid={"home-tall-scene-" + s.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image} srcSet={artSrcSet(s.image)} sizes="(min-width: 1400px) 400px, 320px" alt={"Illustration: " + s.title} loading="lazy" decoding="async" />
                  <strong>{s.title}</strong>
                  <span>{s.passage}{isDone ? " · ✓ Finished" : ""}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="hts-pair">
        {left}
        {right}
      </div>
    </div>
  );
}
