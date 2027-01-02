"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { artSrcSet } from "@/lib/artSrcSet";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { useMeetJesusPlaylist } from "@/components/useMeetJesusPlaylist";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import {
  choosePlan,
  firstIncompletePassage,
  planDayCtaHref,
  planDayReadingLabel,
  resolveReadingHref,
} from "@/lib/readingPlans";
import { withReadFrom } from "@/lib/readBack";
import { homeReaderState, type HomeReaderState } from "@/lib/homeReaderState";
import { RECENT_BOOKS_EVENT, readRecentBooks } from "@/lib/recentBooks";
import { FAVORITES_EVENT, readFavorites } from "@/lib/favorites";
import { readLastScene } from "@/lib/continueProgress";
import { BOOKS } from "@/lib/bible/books";

export interface PlanStage {
  eyebrow: string;
  progress: string;
  image: string;
  title: string;
  passage: string;
  href: string;
  planHref: string;
  pills: { label: string; href: string; done: boolean; current: boolean }[];
}

export interface HomeWideView {
  ready: boolean;
  state: HomeReaderState;
  currentStoryId: string | null;
  doneIds: string[];
  doneCount: number;
  plan: PlanStage | null;
  planUpNext: { title: string; meta: string; href: string }[];
  planTitle: string;
  planId: string | null;
  dayNumber: number | null;
  total: number;
  completedCount: number;
  continueHref: string;
  continueTitle: string;
  continueMeta: string;
}

function slugForBook(name: string): string {
  const n = name.toLowerCase();
  if (n === "psalm" || n === "psalms") return "psalms";
  return n.replace(/\s+/g, "-");
}

function bookDisplay(id: string): string {
  const found = BOOKS.find((b) => b.name.toLowerCase().replace(/\s+/g, "-") === id || (id === "psalms" && b.name === "Psalm"));
  return found ? (found.name === "Psalm" ? "Psalms" : found.name) : id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Live wide-Home reader state, derived from the existing plan and Meet Jesus records. */
export function useHomeWideView(): HomeWideView {
  const playlist = useMeetJesusPlaylist();
  const mj = useMeetJesusHome();
  const { ready, state: planState, todayReading } = useReadingPlan();
  const planActive =
    ready && (todayReading.kind === "today" || todayReading.kind === "keep-reading");
  const planFinished = ready && todayReading.kind === "finished";
  const state = homeReaderState({
    planActive,
    planFinished,
    meetJesusStarted: playlist.started,
    meetJesusAllDone: playlist.allDone || mj.allDone,
  });

  let plan: PlanStage | null = null;
  let planUpNext: HomeWideView["planUpNext"] = [];
  let continueHref = "/plans";
  let continueTitle = "";
  let continueMeta = "";
  if (planActive && todayReading.plan && todayReading.day && todayReading.dayNumber != null) {
    const p = todayReading.plan;
    const day = todayReading.day;
    const passage = firstIncompletePassage(planState, p, day) ?? day.passages[0];
    const resolved = resolveReadingHref(passage);
    const href = withReadFrom(
      planDayCtaHref({ day, dayNumber: todayReading.dayNumber, kind: todayReading.kind, passage }),
      "home",
    );
    const image = sceneImageFor(passage.book, passage.chapter) || resolved.image || "/art/john-water-into-wine.webp";
    const currentIdx = p.days.findIndex((d) => d.day === day.day);
    const start = Math.max(0, Math.min(currentIdx - 3, p.days.length - 7));
    const pills = p.days.slice(start, start + 7).map((d) => {
      const ps = d.passages[0];
      return {
        label: ps?.label ?? d.title,
        href: withReadFrom(resolveReadingHref(ps ?? passage).href, "home"),
        done: d.day < day.day,
        current: d.day === day.day,
      };
    });
    plan = {
      eyebrow: p.title + " · " + p.days.length + " days",
      progress: todayReading.completedCount + " of " + todayReading.total + " days finished",
      image,
      title: resolved.title ?? day.title,
      passage: passage.label,
      href,
      planHref: "/plans/" + p.id + "?from=home",
      pills,
    };
    planUpNext = p.days
      .filter((d) => d.day > day.day)
      .slice(0, 3)
      .map((d) => ({
        title: d.passages[0]?.label ?? d.title,
        meta: "Day " + d.day,
        href: withReadFrom(resolveReadingHref(d.passages[0] ?? passage).href, "home"),
      }));
    continueHref = href;
    continueTitle = p.title;
    // Show the whole day's reading (e.g. "Genesis 1–4"), the same range the phone Today card shows as its title.
    continueMeta = "Day " + todayReading.dayNumber + " of " + todayReading.total + " · " + (planDayReadingLabel(day) || passage.label);
  }

  const currentStoryId = playlist.currentId ?? mj.nextId ?? "water-into-wine";
  const story = MEET_JESUS_STEPS.find((s) => s.id === currentStoryId) ?? MEET_JESUS_STEPS[0];
  if (state === "meet-jesus") {
    continueHref = homeStoryTarget(story.id)?.href ?? "/book/john/2?from=home#v1";
    continueTitle = story.title;
    continueMeta = story.passage;
  }

  return {
    ready,
    state,
    currentStoryId,
    doneIds: mj.doneIds,
    doneCount: mj.doneCount,
    plan,
    planUpNext,
    planTitle: todayReading.plan?.title ?? "",
    planId: todayReading.plan?.id ?? null,
    dayNumber: todayReading.dayNumber,
    total: todayReading.total,
    completedCount: todayReading.completedCount,
    continueHref,
    continueTitle,
    continueMeta,
  };
}

import { getRawBookIndex } from "@/lib/books";

function sceneImageFor(book: string, chapter: number): string | null {
  const scenes = getRawBookIndex(slugForBook(book))?.scenes ?? [];
  const re = new RegExp("(^|\\D)" + chapter + ":");
  const hit = scenes.find((s) => s.thumbnail && re.test(s.reference.split("-")[0] ?? s.reference));
  if (hit) return hit.thumbnail;
  // No painting starts in this chapter: use the nearest painted chapter in the same book.
  let best: { d: number; img: string } | null = null;
  for (const sc of scenes) {
    if (!sc.thumbnail) continue;
    const m = /(\d+):/.exec(sc.reference);
    if (!m) continue;
    const d = Math.abs(Number(m[1]) - chapter);
    if (!best || d < best.d) best = { d, img: sc.thumbnail };
  }
  return best?.img ?? null;
}

export function HomeWideStartCard({ view }: { view: HomeWideView }) {
  if (view.state === "finished") {
    return (
      <div className="hw-start hw-choices" data-testid="home-start-finished" data-reader-state="finished">
        <div className="hw-choice">
          <Link href="/book/genesis/1?from=home#v1" className="hw-choice-btn" data-testid="home-choice-genesis">Start at Genesis</Link>
          <span className="hw-choice-desc">The beginning of the story</span>
        </div>
        <div className="hw-choice">
          <Link href="/book/john/1?from=home#v1" className="hw-choice-btn" data-testid="home-choice-john">Start with John</Link>
          <span className="hw-choice-desc">Learn more about Jesus</span>
        </div>
        <div className="hw-choice">
          <Link href="/plans" className="hw-choice-btn" data-testid="home-choice-plans">Pick a different plan</Link>
          <span className="hw-choice-desc">Browse reading plans</span>
        </div>
      </div>
    );
  }
  if (view.state === "plan") {
    return (
      <div className="hw-start" data-testid="home-start-plan" data-reader-state="plan">
        <div className="hw-resume">
          <div className="hw-badge" aria-hidden="true"><small>Day</small><b>{view.dayNumber ?? 1}</b></div>
          <div className="hw-resume-text">
            <p className="hw-eyebrow">Continue your plan</p>
            <p className="hw-title">{view.continueTitle}</p>
            <p className="hw-meta">{view.continueMeta}</p>
          </div>
          <Link href={view.continueHref} className="hw-cta" data-testid="home-plan-continue">Continue</Link>
        </div>
        <p className="hw-foot">
          <span>{view.planTitle} · {view.completedCount} of {view.total} days finished</span>
          <Link href="/progress" className="hw-link">View Progress →</Link>
        </p>
      </div>
    );
  }
  if (view.state === "meet-jesus") {
    const idx = Math.max(0, MEET_JESUS_STEPS.findIndex((s) => s.id === view.currentStoryId));
    return (
      <div className="hw-start" data-testid="home-start-meet-jesus" data-reader-state="meet-jesus">
        <div className="hw-resume">
          <div className="hw-badge" aria-hidden="true"><small>Story</small><b>{idx + 1}</b></div>
          <div className="hw-resume-text">
            <p className="hw-eyebrow">Continue Meet Jesus</p>
            <p className="hw-title">{view.continueTitle}</p>
            <p className="hw-meta">{view.continueMeta}</p>
          </div>
          <Link href={view.continueHref} className="hw-cta" data-testid="home-meet-jesus-continue">Continue</Link>
        </div>
        <p className="hw-foot">
          <span>{view.doneCount} of 7 Meet Jesus stories finished</span>
          <Link href="/progress" className="hw-link">View Progress →</Link>
        </p>
      </div>
    );
  }
  return (
    <div className="hw-start" data-testid="home-start-new" data-reader-state="new">
      <div className="hw-resume">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hw-thumb" src="/art/john-water-into-wine.webp" srcSet={artSrcSet("/art/john-water-into-wine.webp")} sizes="120px" alt="" />
        <div className="hw-resume-text">
          <p className="hw-eyebrow">Begin here</p>
          <p className="hw-title">Water into Wine</p>
          <p className="hw-meta">John 2:1–12</p>
        </div>
        <Link href={homeStoryTarget("water-into-wine")?.href ?? "/book/john/2?from=home#v1"} className="hw-cta" data-testid="home-begin-cta">Begin</Link>
      </div>
      <p className="hw-foot"><span>New to Emmaus? Start with this story.</span></p>
    </div>
  );
}

const SUGGESTED = [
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

export function HomeWideBand({ view }: { view: HomeWideView }) {
  const [recents, setRecents] = useState<{ id: string; chapter: number }[]>([]);
  const [saved, setSaved] = useState<{ ref: string; translationId: string; count: number } | null>(null);
  const [savedText, setSavedText] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const last = readLastScene();
      const lastHref = typeof last?.href === "string" ? last.href : "";
      const list = readRecentBooks().slice(0, 4).map((r) => {
        const m = new RegExp("^/book/" + r.id + "/(\\d+)").exec(lastHref);
        return { id: r.id, chapter: m ? Number(m[1]) : 1 };
      });
      setRecents(list);
      const favs = readFavorites();
      setSaved(favs[0] ? { ref: favs[0].ref, translationId: favs[0].translationId, count: favs.length } : null);
    };
    sync();
    const events = [RECENT_BOOKS_EVENT, FAVORITES_EVENT, "storage", "pageshow"];
    events.forEach((n) => window.addEventListener(n, sync));
    return () => events.forEach((n) => window.removeEventListener(n, sync));
  }, []);

  useEffect(() => {
    if (!saved || saved.translationId === "esv") {
      setSavedText(null);
      return;
    }
    const ctrl = new AbortController();
    fetch("/api/passage?ref=" + encodeURIComponent(saved.ref) + "&translation=" + encodeURIComponent(saved.translationId), { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        if (!body) return;
        const text = Array.isArray(body.verses) ? body.verses.map((v: { text?: string }) => v.text ?? "").join(" ").trim() : "";
        setSavedText(text || null);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [saved]);

  if (view.state === "new") {
    return (
      <section className="b3-home-card hw-band" aria-label="Suggested reading plans" data-testid="home-band-suggested">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Suggested Reading Plans</h2>
          <Link href="/plans" className="hw-link">See all plans →</Link>
        </div>
        <div className="hw-band-row">
          {SUGGESTED.map((p) => (
            <div className="hw-plan" key={p.id}>
              <div>
                <p className="hw-plan-name">{p.name}</p>
                <p className="hw-plan-meta">{p.meta}</p>
              </div>
              <Link
                href={"/plans/" + p.id}
                className="hw-small-btn"
                onClick={() => {
                  choosePlan(p.id);
                }}
              >
                Start
              </Link>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (view.state === "plan") {
    return (
      <section className="b3-home-card hw-band" aria-label={"Up next in " + view.planTitle} data-testid="home-band-upnext">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Up Next in {view.planTitle}</h2>
          <Link href={"/plans/" + (view.planId ?? "") + "?from=home"} className="hw-link">View plan →</Link>
        </div>
        <div className="hw-band-row">
          {view.planUpNext.length ? view.planUpNext.map((d) => (
            <div className="hw-plan" key={d.meta}>
              <div>
                <p className="hw-plan-name">{d.title}</p>
                <p className="hw-plan-meta">{d.meta}</p>
              </div>
              <Link href={d.href} className="hw-small-btn">Read</Link>
            </div>
          )) : <p className="hw-plan-meta">You are on the last day of this plan.</p>}
        </div>
      </section>
    );
  }

  const chips = recents.length ? recents : FALLBACK_RECENTS;
  return (
    <section className="b3-home-card hw-band hw-band-split" aria-label="Recent books and My Album" data-testid="home-band-recent">
      <div className="hw-band-col">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Recent Books</h2>
          <span className="hw-band-note">Jump right back in</span>
        </div>
        <div className="hw-chips">
          {chips.map((c) => (
            <Link key={c.id} href={"/book/" + c.id + "/" + c.chapter + "?from=home"} className="hw-chip">
              <strong>{bookDisplay(c.id)}</strong> <span>Ch. {c.chapter}</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="hw-band-col">
        <div className="hw-band-head">
          <h2 className="hw-band-title">Saved in My Album</h2>
          <Link href="/collection?from=home" className="hw-link">View all {saved ? saved.count + " " : ""}saved →</Link>
        </div>
        {saved ? (
          <p className="hw-saved">
            {savedText ? <span className="hw-saved-quote">“{savedText}”</span> : null}
            <span className="hw-saved-ref">{saved.ref}{saved.count > 1 ? " · +" + (saved.count - 1) + " more saved" : ""}</span>
          </p>
        ) : (
          <p className="hw-saved"><span className="hw-saved-ref">Verses you save appear here.</span></p>
        )}
      </div>
    </section>
  );
}
