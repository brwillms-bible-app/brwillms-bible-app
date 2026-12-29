"use client";

import { ExpandMark } from "@/components/ExpandMark";
import { isGodOrLordPerson } from "@/lib/divinePeople";
import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { LandingOtherCards, LandingPeopleList } from "./LandingPeople";
import type { PersonRow } from "@/lib/personProfile";
import { cardState, sceneForCard, scenesForBook, scenesForEvaluatingCard, visibleCardsForBook } from "@/lib/cards";
import { bookContinueTarget, finishedChapterCount, sceneCountLabel, groupForHash, groupProgress, lookTargetGroup, openedMapCount, type GroupProgressView, type LandingSections } from "@/lib/bookLanding";
import { recordViewedTimeline } from "@/lib/collectionProgressStore";
import { isBeforeLocked } from "@/lib/trivia";
import { useLandingProgress } from "./useLandingProgress";
import { CommandmentsGroupBody } from "@/components/commandments/CommandmentsGroupBody";
import { tenCommandmentsUnlocked } from "@/lib/tenCommandmentsUnlock";
import { useUltraWide } from "@/lib/useUltraWide";
import { ChaptersHeadExtra, LandingChapterCards } from "./LandingChapterCards";
import type { ChapterArt } from "@/lib/chapterArt";
import { PeopleStrip, ScenesShelf } from "./LandingShelves";
import { HUB_VIEW_EVENT } from "./WideHubPanel";

const WIDE_PANEL_QUERY = "(min-width: 1200px)";
function isWidePanel(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(WIDE_PANEL_QUERY).matches;
}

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

type GroupId = "chapters" | "scenes" | "people" | "maps" | "timeline" | "quiz" | "commandments";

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

/**
 * On an ultra-wide screen only Chapters starts open (UX review, Dec 12, 2026). The other groups start closed as header rows.
 * Maps stay closed until asked (opening a map counts it as opened), and Timeline stays a tap so it is only counted
 * as viewed when the reader opens it.
 */
const ULTRAWIDE_OPEN: ReadonlySet<GroupId> = new Set<GroupId>(["chapters", "scenes", "people"]);

function Group({
  id,
  title,
  meta,
  progress,
  open: openState,
  wide = false,
  headExtra,
  onToggle,
  children,
}: {
  id: GroupId;
  title: string;
  meta: ReactNode;
  progress: GroupProgressView;
  open: boolean;
  /** True on an ultra-wide screen. */
  wide?: boolean;
  /** Ultra-wide only: extra content at the right end of an always-open header. */
  headExtra?: ReactNode;
  onToggle: (id: GroupId) => void;
  children: ReactNode;
}) {
  const bodyId = `landing-group-${id}-body`;
  const tile = wide && ULTRAWIDE_OPEN.has(id);
  const open = openState || tile;
  const headInner = (
    <>
      <ProgressMark progress={progress} />
      <span className="landing-group-text">
        <span className="landing-group-title">{title}</span>
        <span className="landing-group-meta">{meta}</span>
      </span>
      {tile ? null : <ExpandMark expanded={open} />}
    </>
  );
  return (
    <li
      className={`landing-group${open ? " is-open" : ""}${tile ? " is-tile" : ""}`}
      id={`landing-group-${id}`}
      data-testid={`landing-group-${id}`}
    >
      {tile ? (
        <div className="landing-group-head is-static" data-testid={`landing-group-${id}-toggle`}>
          {headInner}
          {headExtra}
        </div>
      ) : (
        <button
          type="button"
          className="landing-group-head"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => onToggle(id)}
          data-testid={`landing-group-${id}-toggle`}
        >
          {headInner}
        </button>
      )}
      {open ? (
        <div id={bodyId} className="landing-group-body">
          {children}
        </div>
      ) : null}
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
  narratedChapters = [],
  sections,
  scenes,
  people,
  personRows,
  mapIds,
  mapsMeta,
  mapsContent,
  timelineMeta,
  timelineContent,
  quiz,
  commandments = false,
}: {
  slug: string;
  bookName: string;
  chapters: { n: number; verses: number; art?: ChapterArt }[];
  /** Chapters that have a recording; they get a small Listen tag. */
  narratedChapters?: number[];
  /** Which groups this book has data for. A group with nothing behind it is not rendered. */
  sections: LandingSections;
  scenes: LandingScene[];
  people: LandingPerson[];
  personRows: PersonRow[];
  mapIds: string[];
  mapsMeta: string;
  mapsContent: ReactNode;
  timelineMeta: string;
  timelineContent: ReactNode;
  quiz: { total: number } | null;
  /** Exodus only: show the Ten Commandments card set, locked until the reader reaches Sinai. */
  commandments?: boolean;
}) {
  const progress = useLandingProgress(slug);
  const ultra = useUltraWide();
  // Wide / ultra-wide left control panel (>= 1200px, Barry Dec 28, 2026): the right canvas shows one view at a time,
  // so the wide hub uses the same card layouts the ultra-wide hub already uses. Phone (< 1200px) is unchanged.
  const [widePanel, setWidePanel] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(WIDE_PANEL_QUERY);
    const sync = () => setWidePanel(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const wide = ultra || widePanel;
  const [open, setOpen] = useState<Record<GroupId, boolean>>({
    chapters: false,
    scenes: false,
    people: false,
    maps: false,
    timeline: false,
    quiz: false,
    commandments: false,
  });
  const toggle = useCallback((id: GroupId) => setOpen((prev) => ({ ...prev, [id]: !prev[id] })), []);

  useEffect(() => {
    const fromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      // The Look door (#look) opens the first group this book has; a hidden group never opens.
      let id = (hash === "look" ? lookTargetGroup(sections) : groupForHash(hash)) as GroupId | undefined;
      if (id && id !== "chapters" && id !== "commandments" && !sections[id as keyof LandingSections]) id = hash === "look" ? undefined : lookTargetGroup(sections);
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
  }, [sections]);

  // Wide panel: a view picked in the left panel (pushState fires no hashchange) opens its group.
  useEffect(() => {
    const onView = (event: Event) => {
      if (!isWidePanel()) return;
      const view = (event as CustomEvent<{ view?: string }>).detail?.view as GroupId | undefined;
      if (!view || !["chapters", "scenes", "people", "maps", "timeline", "quiz", "commandments"].includes(view)) return;
      setOpen((prev) => (prev[view] ? prev : { ...prev, [view]: true }));
    };
    window.addEventListener(HUB_VIEW_EVENT, onView);
    return () => window.removeEventListener(HUB_VIEW_EVENT, onView);
  }, []);

  useEffect(() => {
    if (open.timeline) recordViewedTimeline(slug);
  }, [open.timeline, slug]);

  const bookScenes = useMemo(() => scenesForBook(slug), [slug]);
  const cards = useMemo(() => visibleCardsForBook(slug).filter((card) => !isGodOrLordPerson(card.characterId ?? card.id, card.title)), [slug]);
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
  const commandmentsUnlocked = tenCommandmentsUnlocked(progress);
  const commandmentsProgress = groupProgress(
    commandmentsUnlocked ? 1 : 0,
    1,
    "Locked until you reach Mount Sinai",
    "Ten Commandments open",
  );
  const quizProgress = quiz
    ? groupProgress(quizTaken ? 1 : 0, 1, "Quiz not taken", "Quiz taken")
    : groupProgress(0, 0, "Quiz coming", "Quiz coming");

  return (
    <section className="landing-checklist" id="in-this-book" aria-labelledby="landing-checklist-heading" data-testid="landing-checklist" data-chapter-band={chapters.length <= 28 ? "short" : chapters.length <= 72 ? "medium" : "long"}>
      <h2 id="landing-checklist-heading" className="landing-h2">In this book</h2>
      <p className="landing-lede" data-testid="landing-open-line">Everything is open. You can pick any path first.</p>
      <p className="landing-fine">
        You can open every chapter{sections.scenes && sections.maps ? ", scene, and map" : sections.scenes ? " and scene" : sections.maps ? " and map" : ""}.
        {sections.scenes && cards.length > 0 ? " Cards are earned in My Album as you read." : ""}
        {commandments ? " Only the Ten Commandments card set waits for Mount Sinai; reading is never held back." : ""}
      </p>
      <p className="landing-finished-hint" data-testid="landing-finished-line">✓ means finished.</p>
      <ul className="landing-groups">
        <Group wide={wide}
          id="chapters"
          title="Chapters"
          meta={`${chapters.length} chapters to read · ${bookName} 1–${lastChapter}`}
          progress={chaptersProgress}
          open={open.chapters}
          onToggle={toggle}
          headExtra={
            wide ? (
              <ChaptersHeadExtra
                slug={slug}
                bookName={bookName}
                total={chapters.length}
                finished={finishedChapterCount(progress.completedChapterKeys, slug, chapters.map((c) => c.n))}
                nextChapter={savedChapter ?? chapters.find((c) => !progress.completedChapterKeys.includes(`${slug}:${c.n}`))?.n ?? 1}
                started={savedChapter !== undefined || progress.completedChapterKeys.some((k) => k.startsWith(`${slug}:`))}
              />
            ) : undefined
          }
        >
          {wide ? (
            <>
            <LandingChapterCards slug={slug} bookName={bookName} chapters={chapters} doneKeys={progress.completedChapterKeys} savedChapter={savedChapter} />
            {scenes.some((sc) => sc.thumbnail) ? (
              <div className="hub-tall-scenes" data-testid="hub-tall-scenes">
                <div className="hub-tall-scenes-head">
                  <h3 className="hub-tall-scenes-title">Painted Scenes in {bookName}</h3>
                  <a href="#scenes" className="hub-tall-scenes-all">All {scenes.length} scenes →</a>
                </div>
                <ul className="hub-tall-scenes-grid">
                  {scenes.filter((sc) => sc.thumbnail).slice(0, 12).map((sc) => (
                    <li key={sc.id}>
                      <Link href={`/scene/${sc.id}`} className="hub-tall-scene">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={sc.thumbnail ?? ""} srcSet={artSrcSet(sc.thumbnail ?? "")} sizes="320px" alt={"Illustration: " + sc.title} loading="lazy" decoding="async" />
                        <strong>{sc.title}</strong>
                        <span>{sc.reference}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            </>
          ) : (
          <ol className="landing-chapters">
            {chapters.map((c) => (
              <li key={c.n}>
                <Link href={`/book/${slug}/${c.n}`} className="landing-row-link landing-chapter-row" data-testid={`landing-chapter-${c.n}`}>
                  <span className="landing-chapter-text">
                    <span className="landing-row-title">{bookName} {c.n}</span>
                    <span className="landing-row-meta landing-chapter-verses">{c.verses} verses</span>
                  </span>
                  {savedChapter === c.n ? <span className="landing-here">Where you left off</span> : null}
                  {narratedChapters.includes(c.n) ? <span className="landing-listen-tag" data-testid={`landing-chapter-listen-${c.n}`}>Listen</span> : null}
                </Link>
              </li>
            ))}
          </ol>
          )}
        </Group>

{sections.scenes ? (
        <Group wide={wide}
          id="scenes"
          title="Scenes"
          meta={
            <>
              {sceneCountLabel(builtScenes)}, each with teaching notes
              <span className="landing-thumbs" aria-hidden="true">
                {scenes.slice(0, 8).map((s) =>
                  s.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={s.id} src={s.thumbnail} srcSet={artSrcSet(s.thumbnail)} sizes="320px" alt="" loading="lazy" decoding="async" />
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
          {wide && !widePanel ? <ScenesShelf slug={slug} scenes={scenes} chapterSceneIds={chapters.flatMap((c) => (c.art ? [c.art.sceneId] : []))} all={(
          <ul className="landing-scenes">
            {scenes.map((s) => {
              return (
                <li key={s.id}>
                  <Link href={`/scene/${s.id}`} className="landing-scene-link" data-testid={`landing-scene-${s.id}`}>
                    {s.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.thumbnail} srcSet={artSrcSet(s.thumbnail)} sizes="320px" alt="" loading="lazy" decoding="async" />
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
          )} /> : (
          <ul className="landing-scenes">
            {scenes.map((s) => {
              return (
                <li key={s.id}>
                  <Link href={`/scene/${s.id}`} className="landing-scene-link" data-testid={`landing-scene-${s.id}`}>
                    {s.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.thumbnail} srcSet={artSrcSet(s.thumbnail)} sizes="320px" alt="" loading="lazy" decoding="async" />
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
          )}
        </Group>
        ) : null}

{sections.people ? (
        <Group wide={wide}
          id="people"
          title="People"
          meta={`${people.length} in the cast · ${cards.length} trading cards${progress.ready ? ` · ${earnedCards} earned` : ""}`}
          progress={peopleProgress}
          open={open.people}
          onToggle={toggle}
        >
          <p className="landing-fine">
            {sections.scenes ? "Tap anyone to meet them. Only their trading card is earned, by reading their scene." : "Tap anyone to meet them."}
          </p>
          {wide && !widePanel ? (
            <PeopleStrip
              slug={slug}
              rows={personRows}
              all={
                <>
                  <LandingPeopleList slug={slug} rows={personRows} completed={completed} ready={progress.ready} />
                  <LandingOtherCards slug={slug} bookName={bookName} rows={personRows} completed={completed} ready={progress.ready} />
                </>
              }
            />
          ) : (
            <>
              <LandingPeopleList slug={slug} rows={personRows} completed={completed} ready={progress.ready} />
              <LandingOtherCards slug={slug} bookName={bookName} rows={personRows} completed={completed} ready={progress.ready} />
            </>
          )}
        </Group>
        ) : null}

{sections.maps ? (
        <Group wide={wide} id="maps" title="Maps" meta={mapsMeta} progress={mapsProgress} open={open.maps} onToggle={toggle}>
          {mapsContent}
        </Group>
        ) : null}

{sections.timeline ? (
        <Group wide={wide} id="timeline" title="Timeline" meta={timelineMeta} progress={timelineProgress} open={open.timeline} onToggle={toggle}>
          {timelineContent}
        </Group>
        ) : null}

{sections.quiz ? (
        <Group wide={wide}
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
        ) : null}

{commandments ? (
        <Group wide={wide}
          id="commandments"
          title="The Ten Commandments"
          meta={commandmentsUnlocked ? "Ten cards from Exodus 20 · open" : "Ten cards · opens when you reach Mount Sinai"}
          progress={commandmentsProgress}
          open={open.commandments}
          onToggle={toggle}
        >
          <CommandmentsGroupBody unlocked={commandmentsUnlocked} ready={progress.ready} />
        </Group>
        ) : null}
      </ul>
    </section>
  );
}
