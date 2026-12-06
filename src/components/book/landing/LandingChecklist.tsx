"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { CardSilhouette } from "@/components/collection/CardFrontArt";
import {
  cardForCastPerson,
  cardFrontVisual,
  cardState,
  characterCardsForJourney,
  sceneForCard,
  scenesForBook,
  scenesForEvaluatingCard,
  typeLabel,
  visibleCardsForBook,
  type CardState,
  type CollectionCard,
} from "@/lib/cards";
import { bookContinueTarget, finishedChapterCount, groupForHash, groupProgress, openedMapCount, type GroupProgressView } from "@/lib/bookLanding";
import { recordViewedTimeline } from "@/lib/collectionProgress";
import { isBeforeLocked } from "@/lib/trivia";
import { useLandingProgress } from "./useLandingProgress";

export const LANDING_OPEN_EVENT = "pba:landing-open";

export interface LandingScene {
  id: string;
  title: string;
  reference: string;
  thumbnail: string;
  status: "built" | "coming-soon";
}

export interface LandingPerson {
  id: string;
  name: string;
  role: string;
  cardId?: string;
}

type GroupId = "chapters" | "scenes" | "people" | "maps" | "timeline" | "quiz";

function ProgressMark({ progress }: { progress: GroupProgressView }) {
  return (
    <span
      className={`landing-progress${progress.complete ? " is-done" : ""}`}
      data-progress={progress.complete ? "done" : "count"}
      data-testid="landing-progress"
      title={progress.label}
    >
      {progress.complete ? (
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
          <path d="M4.5 10.5l3.5 3.5 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <span className="landing-progress-count" aria-hidden="true">
          {progress.countText}
        </span>
      )}
      <span className="sr-only">{progress.label}</span>
    </span>
  );
}

function Group({
  id,
  title,
  meta,
  progress,
  open,
  onToggle,
  children,
}: {
  id: GroupId;
  title: string;
  meta: ReactNode;
  progress: GroupProgressView;
  open: boolean;
  onToggle: (id: GroupId) => void;
  children: ReactNode;
}) {
  const bodyId = `landing-group-${id}-body`;
  return (
    <li className={`landing-group${open ? " is-open" : ""}`} id={`landing-group-${id}`} data-testid={`landing-group-${id}`}>
      <button
        type="button"
        className="landing-group-head"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => onToggle(id)}
        data-testid={`landing-group-${id}-toggle`}
      >
        <ProgressMark progress={progress} />
        <span className="landing-group-text">
          <span className="landing-group-title">{title}</span>
          <span className="landing-group-meta">{meta}</span>
        </span>
        <span className="landing-group-chevron" aria-hidden="true" />
      </button>
      {open ? (
        <div id={bodyId} className="landing-group-body">
          {children}
        </div>
      ) : null}
    </li>
  );
}

function CardTile({ card, state, sceneTitle, sceneId }: { card: CollectionCard; state: CardState; sceneTitle?: string; sceneId?: string }) {
  const earned = state === "unlocked";
  const visual = cardFrontVisual(card);
  return (
    <li className={`landing-card${earned ? " is-earned" : " is-unearned"}`} data-testid={`landing-card-${card.id}`} data-state={earned ? "earned" : state === "locked" ? "to-earn" : "coming"}>
      <span className="landing-card-art">
        {earned && visual.kind === "photo" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={visual.src} alt="" style={{ objectPosition: visual.objectPosition }} />
        ) : (
          <CardSilhouette />
        )}
      </span>
      <span className="landing-card-name">{card.title}</span>
      <span className="landing-card-type">{typeLabel(card.type)}</span>
      {earned ? (
        <span className="landing-card-earned">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
            <path d="M3 8.5l3 3 7-7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Earned
        </span>
      ) : state === "locked" && sceneId ? (
        <Link href={`/scene/${sceneId}`} className="landing-card-hint">
          Read {sceneTitle ?? "its scene"} to earn it
        </Link>
      ) : (
        <span className="landing-card-hint">Card coming</span>
      )}
    </li>
  );
}

/**
 * "In this book": an open checklist of chapters, scenes, people, maps, timeline, and quiz.
 * Group headers show a small progress count, or a check once that group is finished.
 * Scene rows themselves carry no marks.
 */
export function LandingChecklist({
  slug,
  bookName,
  chapters,
  scenes,
  people,
  mapIds,
  mapsMeta,
  mapsContent,
  timelineMeta,
  timelineContent,
  quiz,
}: {
  slug: string;
  bookName: string;
  chapters: { n: number; verses: number }[];
  scenes: LandingScene[];
  people: LandingPerson[];
  mapIds: string[];
  mapsMeta: string;
  mapsContent: ReactNode;
  timelineMeta: string;
  timelineContent: ReactNode;
  quiz: { total: number } | null;
}) {
  const progress = useLandingProgress(slug);
  const [open, setOpen] = useState<Record<GroupId, boolean>>({
    chapters: false,
    scenes: false,
    people: false,
    maps: false,
    timeline: false,
    quiz: false,
  });
  const toggle = useCallback((id: GroupId) => setOpen((prev) => ({ ...prev, [id]: !prev[id] })), []);

  useEffect(() => {
    const fromHash = () => {
      const id = groupForHash(window.location.hash) as GroupId | undefined;
      if (!id) return;
      setOpen((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
      window.setTimeout(() => {
        document.getElementById(`landing-group-${id}`)?.scrollIntoView({ block: "start", behavior: "smooth" });
      }, 60);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    window.addEventListener(LANDING_OPEN_EVENT, fromHash);
    return () => {
      window.removeEventListener("hashchange", fromHash);
      window.removeEventListener(LANDING_OPEN_EVENT, fromHash);
    };
  }, []);

  useEffect(() => {
    if (open.timeline) recordViewedTimeline(slug);
  }, [open.timeline, slug]);

  const bookScenes = useMemo(() => scenesForBook(slug), [slug]);
  const cards = useMemo(() => visibleCardsForBook(slug), [slug]);
  const characterCards = useMemo(() => characterCardsForJourney(slug), [slug]);
  const completed = progress.completedSceneIds;

  const cardRows = cards.map((card) => {
    const state = cardState(card, completed, bookScenes);
    const scene = sceneForCard(card, scenesForEvaluatingCard(card, bookScenes));
    return { card, state, scene };
  });
  const collectible = cardRows.filter((row) => row.state !== "coming-soon").length;
  const earnedCards = cardRows.filter((row) => row.state === "unlocked").length;

  const builtScenes = scenes.filter((s) => s.status === "built");
  const readScenes = builtScenes.filter((s) => completed.includes(s.id)).length;
  const nextUnread = builtScenes.find((s) => !completed.includes(s.id));
  const savedChapter = bookContinueTarget(slug, progress.last)?.chapter;
  const quizTaken = Boolean(progress.trivia && (isBeforeLocked(progress.trivia) || progress.trivia.after));
  const portraits = people.filter((p) => cardForCastPerson(p, characterCards)?.portrait).length;
  const lastChapter = chapters[chapters.length - 1]?.n ?? 0;
  const chaptersDone = finishedChapterCount(
    progress.completedChapterKeys,
    slug,
    chapters.map((c) => c.n),
  );
  const mapsDone = openedMapCount(progress.openedMapIds, mapIds);
  const timelineViewed = progress.viewedTimelineBooks.includes(slug);

  const chaptersProgress = groupProgress(
    chaptersDone,
    chapters.length,
    `${chaptersDone} of ${chapters.length} chapters finished`,
    "All chapters finished",
  );
  const scenesProgress = groupProgress(
    readScenes,
    builtScenes.length,
    `${readScenes} of ${builtScenes.length} scenes read`,
    "All scenes read",
  );
  const peopleProgress = groupProgress(
    earnedCards,
    collectible,
    `${earnedCards} of ${collectible} cards earned`,
    "Every card earned",
  );
  const mapsProgress = groupProgress(
    mapsDone,
    mapIds.length,
    `${mapsDone} of ${mapIds.length} maps opened`,
    "All maps opened",
  );
  const timelineProgress = groupProgress(
    timelineViewed ? 1 : 0,
    1,
    "Timeline not viewed yet",
    "Timeline viewed",
  );
  const quizProgress = quiz
    ? groupProgress(quizTaken ? 1 : 0, 1, "Quiz not taken", "Quiz taken")
    : groupProgress(0, 0, "Quiz coming", "Quiz coming");

  return (
    <section className="landing-checklist" id="in-this-book" aria-labelledby="landing-checklist-heading" data-testid="landing-checklist">
      <h2 id="landing-checklist-heading" className="landing-h2">In this book</h2>
      <p className="landing-lede" data-testid="landing-open-line">Everything is open. You can pick any path first.</p>
      <p className="landing-fine">You can open every chapter, scene, and map. Cards are earned in My Album as you read.</p>
      <p className="landing-finished-hint" data-testid="landing-finished-line">✓ means finished.</p>
      <ul className="landing-groups">
        <Group
          id="chapters"
          title="Chapters"
          meta={`${chapters.length} chapters to read · ${bookName} 1–${lastChapter}`}
          progress={chaptersProgress}
          open={open.chapters}
          onToggle={toggle}
        >
          <ol className="landing-chapters">
            {chapters.map((c) => (
              <li key={c.n}>
                <Link href={`/book/${slug}/${c.n}`} className="landing-row-link" data-testid={`landing-chapter-${c.n}`}>
                  <span className="landing-row-title">{bookName} {c.n}</span>
                  <span className="landing-row-meta">{c.verses} verses</span>
                  {savedChapter === c.n ? <span className="landing-here">Where you left off</span> : null}
                </Link>
              </li>
            ))}
          </ol>
        </Group>

        <Group
          id="scenes"
          title="Scenes"
          meta={
            <>
              {builtScenes.length} illustrated scenes, each with teaching notes
              <span className="landing-thumbs" aria-hidden="true">
                {scenes.slice(0, 8).map((s) =>
                  s.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={s.id} src={s.thumbnail} alt="" loading="lazy" />
                  ) : null,
                )}
              </span>
            </>
          }
          progress={scenesProgress}
          open={open.scenes}
          onToggle={toggle}
        >
          {nextUnread ? (
            <p className="landing-next-unread">
              <Link href={`/scene/${nextUnread.id}`} className="hub-link" data-testid="landing-next-unread">
                Next unread scene: {nextUnread.title}
              </Link>
            </p>
          ) : null}
          <ul className="landing-scenes">
            {scenes.map((s) => {
              return (
                <li key={s.id}>
                  <Link href={`/scene/${s.id}`} className="landing-scene-link" data-testid={`landing-scene-${s.id}`}>
                    {s.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.thumbnail} alt="" loading="lazy" />
                    ) : (
                      <span className="landing-scene-art-coming">Art coming</span>
                    )}
                    <span className="landing-row-text">
                      <span className="landing-row-title">{s.title}</span>
                      <span className="landing-row-meta">{s.reference}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Group>

        <Group
          id="people"
          title="People"
          meta={`${people.length} in the cast · ${portraits} portraits · ${cards.length} trading cards${progress.ready ? ` · ${earnedCards} earned` : ""}`}
          progress={peopleProgress}
          open={open.people}
          onToggle={toggle}
        >
          <ul className="landing-people">
            {people.map((person) => {
              const card = cardForCastPerson(person, characterCards);
              const state = card ? cardState(card, completed, scenesForEvaluatingCard(card, bookScenes)) : undefined;
              const visual = card ? cardFrontVisual(card) : undefined;
              const earned = state === "unlocked";
              return (
                <li key={person.id} className="landing-person" data-testid={`landing-person-${person.id}`}>
                  <span className={`landing-portrait${earned ? " is-earned" : ""}`}>
                    {earned && visual?.kind === "photo" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={visual.src} alt="" style={{ objectPosition: visual.objectPosition }} />
                    ) : (
                      <CardSilhouette />
                    )}
                  </span>
                  <span className="landing-row-text">
                    <span className="landing-row-title">{person.name}</span>
                    <span className="landing-row-meta">{person.role}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="landing-cards-head">
            <h3>Trading cards</h3>
            <Link href="/collection" className="hub-link">
              My Album
            </Link>
          </div>
          <p className="landing-fine">Cards you haven’t earned yet show as a silhouette. Read their scene to earn them.</p>
          <ul className="landing-cards" data-testid="landing-cards">
            {cardRows.map(({ card, state, scene }) => (
              <CardTile key={card.id} card={card} state={state} sceneTitle={scene?.title} sceneId={scene?.status === "built" ? scene.id : undefined} />
            ))}
          </ul>
        </Group>

        <Group id="maps" title="Maps" meta={mapsMeta} progress={mapsProgress} open={open.maps} onToggle={toggle}>
          {mapsContent}
        </Group>

        <Group id="timeline" title="Timeline" meta={timelineMeta} progress={timelineProgress} open={open.timeline} onToggle={toggle}>
          {timelineContent}
        </Group>

        <Group
          id="quiz"
          title="Quiz"
          meta={quiz ? `${quiz.total} questions · a before-reading quiz and an after-reading quiz` : "Quiz coming"}
          progress={quizProgress}
          open={open.quiz}
          onToggle={toggle}
        >
          {quiz ? (
            <p className="landing-quiz-line">
              {quizTaken ? "You’ve already taken the before-reading quiz. " : "Optional. Try it before you read, then again after. "}
              Reading and your card album are never held back by it.{" "}
              <Link href={`/trivia/${slug}`} className="hub-link" data-testid="landing-quiz-link">
                {quizTaken ? "Retake the quiz" : `Open the ${bookName} quiz`}
              </Link>
            </p>
          ) : (
            <p className="landing-quiz-line">The {bookName} quiz isn’t written yet.</p>
          )}
        </Group>
      </ul>
    </section>
  );
}
