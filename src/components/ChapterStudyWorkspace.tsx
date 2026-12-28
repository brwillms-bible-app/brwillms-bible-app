"use client";

import Link from "next/link";
import { Children, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ReaderViewSwitch } from "@/components/ReaderViewSwitch";
import { MapPanel } from "@/components/MapPanel";
import { ChapterStudyProvider, useChapterStudy, type StudyTabId } from "@/components/ChapterStudyContext";
import type { ChapterStudyData, StudyPerson } from "@/lib/chapterStudyData";
import { artSrcSet } from "@/lib/artSrcSet";
import "@/app/wide-left-panel.css";

const STUDY_TABS: readonly { id: StudyTabId; label: string }[] = [
  { id: "art", label: "Art" },
  { id: "map", label: "Map" },
  { id: "people", label: "People" },
  { id: "history", label: "History" },
  { id: "quiz", label: "Quiz" },
];

function chapterWindow(current: number, total: number, max = 30): number[] {
  if (total <= max) return Array.from({ length: total }, (_, i) => i + 1);
  const half = Math.floor(max / 2);
  let start = Math.max(1, current - half);
  let end = start + max - 1;
  if (end > total) {
    end = total;
    start = Math.max(1, end - max + 1);
  }
  const out: number[] = [];
  for (let c = start; c <= end; c++) out.push(c);
  return out;
}

function StudyTopBar({
  back,
  bookName,
  chapter,
  lastChapter,
  headingSlot,
}: {
  back: ReactNode;
  bookName: string;
  chapter: number;
  lastChapter: number;
  headingSlot: (el: HTMLDivElement | null) => void;
}) {
  const { focusMode, toggleFocusMode } = useChapterStudy();
  return (
    <div className="b3-study-topbar" data-testid="study-topbar">
      {back}
      <div className="b3-study-topbar-meta">
        <div className="b3-study-heading-slot" ref={headingSlot} data-testid="study-heading-slot" />
        <span className="b3-study-crumb">
          {bookName} · Ch. {chapter} of {lastChapter}
        </span>
        <ReaderViewSwitch focused={focusMode} onToggle={toggleFocusMode} className="b3-focus-toggle" />
      </div>
    </div>
  );
}

function StudyLeftRail({ data, back }: { data: ChapterStudyData; back?: ReactNode }) {
  const { activeSceneId, selectScene, focusMode, toggleFocusMode } = useChapterStudy();
  const chapters = useMemo(
    () => chapterWindow(data.chapter, data.lastChapter, 30),
    [data.chapter, data.lastChapter],
  );

  const handleSceneClick = (sceneId: string, beforeVerse: number) => {
    selectScene(sceneId, { openTab: "art" });
    const el = document.getElementById("v" + beforeVerse);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <aside className="b3-study-left" aria-label="Chapter and scene navigation" data-testid="chapter-left-rail">
      <div className="b3-rail-body" inert={focusMode || undefined}>
      {back ? <div className="wide-reader-back">{back}</div> : null}
      <div className="b3-rail-card">
        <div className="b3-rail-head">
          <h2 className="b3-rail-title">Chapters</h2>
          <span className="b3-rail-meta">
            {data.chapter} of {data.lastChapter}
          </span>
        </div>
        <div className="b3-chapter-grid" role="navigation" aria-label={data.bookName + " chapters"}>
          {chapters.map((c) => {
            const active = c === data.chapter;
            return (
              <Link
                key={c}
                href={data.baseHref + "/" + c + data.fromSuffix}
                className={"b3-ch-pill" + (active ? " is-active" : "")}
                aria-current={active ? "page" : undefined}
              >
                {c}
              </Link>
            );
          })}
        </div>
        {data.lastChapter > 30 ? (
          <div className="b3-ch-jump-row">
            {data.chapter > 1 ? (
              <Link href={data.baseHref + "/1" + data.fromSuffix} className="b3-mini-link">
                Ch. 1
              </Link>
            ) : null}
            {data.chapter < data.lastChapter ? (
              <Link href={data.baseHref + "/" + data.lastChapter + data.fromSuffix} className="b3-mini-link">
                Ch. {data.lastChapter}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      {data.scenes.length > 0 ? (
        <div className="b3-rail-card">
          <div className="b3-rail-head">
            <h2 className="b3-rail-title">In this chapter</h2>
            <span className="b3-rail-meta">{data.scenes.length}</span>
          </div>
          <ol className="b3-scene-list" data-testid="study-scene-list">
            {data.scenes.map((scene) => {
              const isSelected = scene.id === activeSceneId;
              return (
                <li key={scene.id}>
                  <button
                    type="button"
                    className={"b3-scene-btn" + (isSelected ? " is-active" : "")}
                    onClick={() => handleSceneClick(scene.id, scene.beforeVerse)}
                    aria-current={isSelected ? "true" : undefined}
                  >
                    <span className="b3-scene-btn-title">{scene.title}</span>
                    <span className="b3-scene-btn-range">{scene.rangeLabel}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      <WideStudySwitcher />

      <nav className="wide-reader-prevnext" aria-label="Previous and next chapter" data-testid="wide-reader-prevnext">
        {data.chapter > 1 ? (
          <Link href={data.baseHref + "/" + (data.chapter - 1) + data.fromSuffix} className="wide-reader-step">
            ← Previous: {data.bookName} {data.chapter - 1}
          </Link>
        ) : (
          <Link href={data.baseHref} className="wide-reader-step">
            ← {data.bookName} overview
          </Link>
        )}
        {data.chapter < data.lastChapter ? (
          <Link href={data.baseHref + "/" + (data.chapter + 1) + data.fromSuffix} className="wide-reader-step">
            Next: {data.bookName} {data.chapter + 1} →
          </Link>
        ) : null}
      </nav>
      </div>
      {focusMode ? (
        <button
          type="button"
          className="b3-popout-return"
          data-testid="focus-return-left"
          aria-label="Return to Study view"
          onClick={toggleFocusMode}
        >
          <span>Return to Study view</span>
        </button>
      ) : null}
    </aside>
  );
}

const WIDE_STUDY_HASHES: readonly StudyTabId[] = ["art", "map", "people", "history", "quiz"];

/** Wide / ultra-wide (>= 1200px): the one study-view switcher, moved here from the right panel's tab row. */
function WideStudySwitcher() {
  const { activeTab, setActiveTab } = useChapterStudy();
  useEffect(() => {
    const fromHash = () => {
      if (!window.matchMedia("(min-width: 1200px)").matches) return;
      const key = window.location.hash.replace(/^#/, "") as StudyTabId;
      if (WIDE_STUDY_HASHES.includes(key)) setActiveTab(key);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [setActiveTab]);
  const pick = (tab: StudyTabId) => {
    setActiveTab(tab);
    if (window.location.hash !== "#" + tab) window.history.replaceState(null, "", "#" + tab);
  };
  return (
    <div className="b3-rail-card wide-reader-views" data-testid="wide-reader-views">
      <div className="b3-rail-head">
        <h2 className="b3-rail-title">Study views</h2>
      </div>
      <ul className="wide-hub-switch" role="list">
        {STUDY_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <li key={tab.id}>
              <button
                type="button"
                className={"wide-hub-switch-btn wide-reader-view-btn" + (active ? " is-active" : "")}
                aria-current={active ? "true" : undefined}
                onClick={() => pick(tab.id)}
                data-testid={"wide-reader-view-" + tab.id}
              >
                <span className="wide-hub-switch-label">{tab.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ArtTabContent({ data }: { data: ChapterStudyData }) {
  const { activeSceneId, selectScene, setActiveTab, selectPerson } = useChapterStudy();
  const activeIdx = Math.max(
    0,
    data.scenes.findIndex((s) => s.id === activeSceneId),
  );
  const activeScene = data.scenes[activeIdx] ?? data.scenes[0] ?? null;

  if (!activeScene) {
    return (
      <div className="b3-tab-pane" data-testid="study-pane-art">
        <div className="b3-glance-card">
          <p className="b3-pane-eyebrow">Book at a glance</p>
          <h3 className="b3-pane-title">{data.bookName}</h3>
          {data.synopsis ? <p className="b3-pane-body">{data.synopsis}</p> : null}
          <p className="b3-pane-muted">
            Chapter {data.chapter} of {data.lastChapter}. Illustrated scenes for this book are on the way—explore the{" "}
            <strong>Map</strong>, <strong>People</strong>, <strong>History</strong>, and <strong>Quiz</strong> tabs right
            beside Scripture as you read.
          </p>
          {data.hasBookHub ? (
            <Link href={"/book/" + data.slug} className="b3-inline-action">
              {data.bookName} overview →
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  const prevScene = activeIdx > 0 ? data.scenes[activeIdx - 1] : null;
  const nextScene = activeIdx < data.scenes.length - 1 ? data.scenes[activeIdx + 1] : null;

  const jumpToPerson = (name: string) => {
    const match = data.people.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (match) selectPerson(match.id);
    setActiveTab("people");
  };

  return (
    <div className="b3-tab-pane" data-testid="study-pane-art">
      {data.scenes.length > 1 ? (
        <div className="b3-scene-pager" aria-label="Scene switcher">
          <button
            type="button"
            className="b3-pager-btn"
            disabled={!prevScene}
            onClick={() => prevScene && selectScene(prevScene.id)}
          >
            ← Prev
          </button>
          <span className="b3-pager-count">
            Scene {activeIdx + 1} of {data.scenes.length}
          </span>
          <button
            type="button"
            className="b3-pager-btn"
            disabled={!nextScene}
            onClick={() => nextScene && selectScene(nextScene.id)}
          >
            Next →
          </button>
        </div>
      ) : null}

      {activeScene.thumbnail ? (
        <div className="b3-art-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeScene.thumbnail}
            srcSet={artSrcSet(activeScene.thumbnail)}
            sizes="(min-width: 1200px) 380px, 92vw"
            alt={activeScene.title}
            className="b3-art-img"
          />
        </div>
      ) : null}

      <div className="b3-art-meta">
        <p className="b3-pane-eyebrow">{activeScene.rangeLabel}</p>
        <h3 className="b3-pane-title">{activeScene.title}</h3>
        {activeScene.summary ? <p className="b3-pane-body">{activeScene.summary}</p> : null}
        {activeScene.whyItMatters ? (
          <div className="b3-note-box">
            <strong className="b3-note-label">Why it matters</strong>
            <p>{activeScene.whyItMatters}</p>
          </div>
        ) : null}

        {activeScene.who && activeScene.who.length > 0 ? (
          <div className="b3-chip-group">
            <span className="b3-chip-label">People</span>
            <div className="b3-chips">
              {activeScene.who.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="b3-meta-chip"
                  onClick={() => jumpToPerson(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {activeScene.where && activeScene.where.length > 0 ? (
          <div className="b3-chip-group">
            <span className="b3-chip-label">Places</span>
            <div className="b3-chips">
              {activeScene.where.map((place) => (
                <button
                  key={place}
                  type="button"
                  className="b3-meta-chip"
                  onClick={() => setActiveTab("map")}
                >
                  {place}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="b3-pane-actions">
          <a href={"#v" + activeScene.beforeVerse} className="b3-action-pill">
            Jump to v. {activeScene.beforeVerse}
          </a>
          <Link href={"/scene/" + activeScene.id} className="b3-inline-action">
            Full scene view →
          </Link>
        </div>
      </div>
    </div>
  );
}

function MapTabContent({ data }: { data: ChapterStudyData }) {
  if (!data.map || !data.mapId) {
    return (
      <div className="b3-tab-pane" data-testid="study-pane-map">
        <p className="b3-pane-muted">
          No dedicated map is linked to {data.bookName} yet. You can explore all biblical regions on the Maps page.
        </p>
        <Link href="/maps" className="b3-inline-action">
          Open Maps workspace →
        </Link>
      </div>
    );
  }

  return (
    <div className="b3-tab-pane b3-map-pane" data-testid="study-pane-map">
      <MapPanel
        map={data.map}
        mapId={data.mapId}
        preferredPlaces={data.mapPreferredPlaces}
        bookSlug={data.slug}
        browseAllPlaces
      />
    </div>
  );
}

function PeopleTabContent({ data }: { data: ChapterStudyData }) {
  const { selectedPersonId, selectPerson } = useChapterStudy();
  const activePerson: StudyPerson | null =
    data.people.find((p) => p.id === selectedPersonId) ?? data.people[0] ?? null;

  if (data.people.length === 0) {
    return (
      <div className="b3-tab-pane" data-testid="study-pane-people">
        <p className="b3-pane-muted">Character profiles for {data.bookName} are being prepared.</p>
      </div>
    );
  }

  return (
    <div className="b3-tab-pane" data-testid="study-pane-people">
      <div className="b3-people-pills" role="list" aria-label={"People in " + data.bookName}>
        {data.people.map((person) => {
          const isSelected = activePerson?.id === person.id;
          return (
            <button
              key={person.id}
              type="button"
              className={"b3-person-pill" + (isSelected ? " is-active" : "")}
              onClick={() => selectPerson(person.id)}
              aria-pressed={isSelected}
            >
              {/* Wide screens show each person as a portrait tile (hidden below 1200px). The LORD is shown only as light. */}
              <span className={"wide-person-tile-art" + (person.asLight ? " is-light" : "")} aria-hidden="true">
                {person.asLight ? (
                  <span className="wide-person-light" />
                ) : person.portrait ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={person.portrait.src} alt="" loading="lazy" decoding="async" style={{ objectPosition: person.portrait.objectPosition }} />
                ) : (
                  <span className="wide-person-initial">{person.name.slice(0, 1)}</span>
                )}
              </span>
              <span className="wide-person-tile-name">{person.name}</span>
            </button>
          );
        })}
      </div>

      {activePerson ? (
        <article className="b3-person-detail" data-testid="study-person-detail">
          {activePerson.asLight ? (
            /* The LORD is shown only as light, never as a human portrait (Barry's rule). Wide screens only; phone unchanged. */
            <div className="b3-person-portrait-wrap b3-person-light-wrap" data-testid="study-person-light" aria-hidden="true">
              <span className="b3-person-light" />
              <span className="b3-person-light-caption">Voice, light, and presence</span>
            </div>
          ) : activePerson.portrait ? (
            <div className="b3-person-portrait-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePerson.portrait.src}
                alt={activePerson.name}
                style={{ objectPosition: activePerson.portrait.objectPosition }}
                className="b3-person-portrait"
              />
            </div>
          ) : null}
          <div className="b3-person-copy">
            <h3 className="b3-pane-title">{activePerson.name}</h3>
            <p className="b3-person-role">{activePerson.role}</p>
            {activePerson.blurb ? <p className="b3-pane-body">{activePerson.blurb}</p> : null}
            {activePerson.keyMoment ? (
              <div className="b3-note-box">
                <strong className="b3-note-label">Key moment</strong>
                <p>{activePerson.keyMoment}</p>
              </div>
            ) : null}
            {activePerson.passageRef ? (
              <p className="b3-pane-muted">Key passage: {activePerson.passageRef}</p>
            ) : null}
          </div>
        </article>
      ) : null}
    </div>
  );
}

function HistoryTabContent({ data }: { data: ChapterStudyData }) {
  if (data.history.length === 0) {
    return (
      <div className="b3-tab-pane" data-testid="study-pane-history">
        <p className="b3-pane-muted">
          No outside historical witnesses are linked to {data.bookName} yet.
        </p>
      </div>
    );
  }

  return (
    <div className="b3-tab-pane" data-testid="study-pane-history">
      <p className="b3-pane-eyebrow">In History · Outside witnesses</p>
      <ul className="b3-history-list">
        {data.history.map((entry) => (
          <li key={entry.id} className="b3-history-card">
            <h3 className="b3-history-title">{entry.title}</h3>
            <p className="b3-history-meta">
              {entry.source} · {entry.date}
            </p>
            <p className="b3-pane-body">{entry.summary}</p>
            <p className="b3-history-limits">
              <strong>Note:</strong> {entry.limits}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function QuizTabContent({ data }: { data: ChapterStudyData }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>([]);

  useEffect(() => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setAnsweredCount(0);
    setResults([]);
  }, [data.slug]);

  if (data.quizQuestions.length === 0) {
    return (
      <div className="b3-tab-pane" data-testid="study-pane-quiz">
        <p className="b3-pane-muted">A quiz for {data.bookName} is coming soon.</p>
      </div>
    );
  }

  const current = data.quizQuestions[index] ?? data.quizQuestions[0];
  const isFinished = index >= data.quizQuestions.length;

  const choose = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    setAnsweredCount((c) => c + 1);
    const right = optIdx === current.correctIndex;
    if (right) {
      setScore((s) => s + 1);
    }
    setResults((prev) => {
      const nextResults = [...prev];
      nextResults[index] = right;
      return nextResults;
    });
  };

  const next = () => {
    setPicked(null);
    setIndex((i) => i + 1);
  };

  const restart = () => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setAnsweredCount(0);
    setResults([]);
  };

  const showVerseInChapter = (verse: number) => {
    const el = document.getElementById("v" + verse);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.add("b3-quiz-verse-flash");
    window.setTimeout(() => el.classList.remove("b3-quiz-verse-flash"), 2400);
  };

  const progressList = (
    <ol className="b3-quiz-progress" aria-label="Quick check progress">
      {data.quizQuestions.map((q, i) => {
        const result = results[i];
        const isCurrent = !isFinished && i === index;
        let state = "To come";
        let mark = String(i + 1);
        let cls = "b3-quiz-progress-item";
        if (result === true) {
          state = "Right";
          mark = "✓";
          cls += " is-right";
        } else if (result === false) {
          state = "Missed";
          mark = "✗";
          cls += " is-missed";
        }
        if (isCurrent) cls += " is-current";
        return (
          <li key={q.id} className={cls} aria-current={isCurrent ? "step" : undefined}>
            <span className="b3-quiz-progress-mark" aria-hidden="true">
              {mark}
            </span>
            <span className="b3-quiz-progress-label">Question {i + 1}</span>
            <span className="b3-quiz-progress-state">{isCurrent && result == null ? "Now" : state}</span>
          </li>
        );
      })}
    </ol>
  );

  let companion: ReactNode;
  if (isFinished) {
    companion = (
      <>
        <p className="b3-pane-eyebrow">Quick check complete</p>
        <h3 className="b3-quiz-verse-title">
          You got {score} of {data.quizQuestions.length}
        </h3>
        <p className="b3-quiz-verse-note">Here is how each question went.</p>
        {progressList}
      </>
    );
  } else if (picked !== null) {
    const verses = current.proofVerses ?? [];
    const proofChapter = current.proofChapter;
    const startVerse = current.proofVerseStart ?? verses[0]?.verse;
    const inThisChapter = proofChapter === data.chapter;
    companion = (
      <>
        <p className="b3-pane-eyebrow">Verse behind this question</p>
        <h3 className="b3-quiz-verse-title">{current.verseRef}</h3>
        {verses.length > 0 ? (
          <blockquote className="b3-quiz-verse-quote" data-testid="study-quiz-verse-quote">
            {verses.map((v) => (
              <span key={v.verse} className="b3-quiz-verse-line">
                <sup className="b3-quiz-verse-num">{v.verse}</sup>
                {v.text}{" "}
              </span>
            ))}
          </blockquote>
        ) : null}
        {startVerse ? (
          inThisChapter ? (
            <button
              type="button"
              className="b3-inline-action b3-quiz-verse-jump"
              onClick={() => showVerseInChapter(startVerse)}
              data-testid="study-quiz-show-verse"
            >
              Show this verse in the chapter ↓
            </button>
          ) : proofChapter ? (
            <Link
              href={data.baseHref + "/" + proofChapter + "#v" + startVerse}
              className="b3-inline-action b3-quiz-verse-jump"
              data-testid="study-quiz-verse-link"
            >
              Read {data.bookName} {proofChapter} →
            </Link>
          ) : null
        ) : null}
        <div className="b3-quiz-verse-why">
          <p className="b3-pane-eyebrow">Why</p>
          <p className="b3-quiz-verse-why-text">{current.explanation}</p>
        </div>
        {progressList}
      </>
    );
  } else {
    companion = (
      <>
        <p className="b3-pane-eyebrow">Verse behind this question</p>
        <h3 className="b3-quiz-verse-title">Shown after you answer</h3>
        <p className="b3-quiz-verse-note">
          Choose an answer to Question {index + 1}. The verse this question is about, and why the answer is right, will
          appear here.
        </p>
        {progressList}
      </>
    );
  }

  let body: ReactNode;
  if (isFinished) {
    body = (
      <div className="b3-quiz-done">
        <p className="b3-pane-eyebrow">Quick Check Complete</p>
        <h3 className="b3-pane-title">
          You got {score} of {data.quizQuestions.length}
        </h3>
        <p className="b3-pane-body">
          Well done exploring {data.bookName}. Ready for the full {data.totalQuizQuestions}-question quiz?
        </p>
        <div className="b3-pane-actions">
          <button type="button" className="b3-action-pill" onClick={restart}>
            Try again
          </button>
          <Link href={"/trivia/" + data.slug} className="b3-inline-action">
            Full {data.bookName} quiz →
          </Link>
        </div>
      </div>
    );
  } else {
    body = (
      <>
        <div className="b3-quiz-head">
          <span className="b3-pane-eyebrow">
            Question {index + 1} of {data.quizQuestions.length}
          </span>
          {answeredCount > 0 ? (
            <span className="b3-rail-meta">
              Score: {score}/{answeredCount}
            </span>
          ) : null}
        </div>
        <h3 className="b3-quiz-question">{current.question}</h3>
        <div className="b3-quiz-options">
          {current.options.map((opt, optIdx) => {
            const isPicked = picked === optIdx;
            const isCorrect = optIdx === current.correctIndex;
            let cls = "b3-quiz-opt";
            if (picked !== null) {
              if (isCorrect) cls += " is-correct";
              else if (isPicked) cls += " is-wrong";
            }
            return (
              <button
                key={opt}
                type="button"
                className={cls}
                disabled={picked !== null}
                onClick={() => choose(optIdx)}
                data-testid={"study-quiz-opt-" + optIdx}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {picked !== null ? (
          <div className="b3-note-box b3-quiz-feedback" data-testid="study-quiz-feedback">
            <strong className="b3-note-label">
              {picked === current.correctIndex ? "Correct!" : "Good try"} · {current.verseRef}
            </strong>
            <p className="b3-quiz-feedback-why">{current.explanation}</p>
            <button type="button" className="b3-action-pill" onClick={next}>
              {index + 1 < data.quizQuestions.length ? "Next question →" : "See score"}
            </button>
          </div>
        ) : null}

        <div className="b3-quiz-footer">
          <Link href={"/trivia/" + data.slug} className="b3-inline-action">
            Open full {data.totalQuizQuestions}-question quiz →
          </Link>
        </div>
      </>
    );
  }

  return (
    <div className="b3-tab-pane b3-quiz-pane" data-testid="study-pane-quiz">
      <div className="b3-quiz-layout">
        <div className="b3-quiz-main">{body}</div>
        <aside className="b3-quiz-verse-card" aria-label="Verse behind this question" data-testid="study-quiz-verse-card">
          {companion}
        </aside>
      </div>
    </div>
  );
}

function CompanionPanelBody({ data }: { data: ChapterStudyData }) {
  const { activeTab, setActiveTab } = useChapterStudy();

  return (
    <div className="b3-companion-inner">
      <div className="b3-tab-bar" role="tablist" aria-label="Study companion tabs">
        {STUDY_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={"b3-tab-btn" + (selected ? " is-active" : "")}
              onClick={() => setActiveTab(tab.id)}
              data-testid={"study-tab-" + tab.id}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="b3-tab-scroll">
        {activeTab === "art" ? <ArtTabContent data={data} /> : null}
        {activeTab === "map" ? <MapTabContent data={data} /> : null}
        {activeTab === "people" ? <PeopleTabContent data={data} /> : null}
        {activeTab === "history" ? <HistoryTabContent data={data} /> : null}
        {activeTab === "quiz" ? <QuizTabContent data={data} /> : null}
      </div>
    </div>
  );
}

function StudyRightRail({ data }: { data: ChapterStudyData }) {
  const { focusMode, toggleFocusMode } = useChapterStudy();

  return (
    <aside className="b3-study-right" aria-label="Interactive study companion" data-testid="chapter-right-rail">
      <div className="b3-rail-body" inert={focusMode || undefined}>
        <CompanionPanelBody data={data} />
      </div>
      {focusMode ? (
        <button
          type="button"
          className="b3-popout-return"
          data-testid="focus-return-right"
          aria-label="Return to Study view"
          onClick={toggleFocusMode}
        >
          <span>Return to Study view</span>
        </button>
      ) : null}
    </aside>
  );
}

function PhoneCompanionBarAndSheet({ data }: { data: ChapterStudyData }) {
  const { activeTab, mobileSheetOpen, openMobileTab, closeMobileSheet } = useChapterStudy();

  return (
    <>
      <nav className="b3-phone-bar" aria-label="Study companion" data-testid="phone-companion-bar">
        {STUDY_TABS.map((tab) => {
          const active = mobileSheetOpen && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={"b3-phone-tab" + (active ? " is-active" : "")}
              onClick={() => openMobileTab(tab.id)}
              data-testid={"phone-tab-" + tab.id}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {mobileSheetOpen ? (
        <div className="b3-phone-sheet-backdrop" onClick={closeMobileSheet}>
          <div
            className="b3-phone-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={data.bookName + " " + data.chapter + " study companion"}
            data-testid="phone-companion-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="b3-phone-sheet-head">
              <strong>
                {data.bookName} {data.chapter} · Study Companion
              </strong>
              <button
                type="button"
                className="b3-phone-sheet-close"
                onClick={closeMobileSheet}
                aria-label="Close study companion"
                data-testid="phone-companion-close"
              >
                ×
              </button>
            </div>
            <CompanionPanelBody data={data} />
          </div>
        </div>
      ) : null}
    </>
  );
}

function pickDefaultTab(data: ChapterStudyData): StudyTabId {
  if (data.scenes.length > 0) return "art";
  if (data.map && data.mapId) return "map";
  if (data.people.length > 0) return "people";
  if (data.history.length > 0) return "history";
  if (data.quizQuestions.length > 0) return "quiz";
  return "art";
}

export function ChapterStudyWorkspace({
  data,
  back,
  children,
}: {
  data: ChapterStudyData;
  back: ReactNode;
  children: ReactNode;
}) {
  const defaultTab = pickDefaultTab(data);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [wide, setWide] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 1200px)");
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Wide screens lock the outer page. If the wheel is over an area that cannot scroll itself
  // (the empty sides in Focus view, or the top bar), send it to the reading column.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || !window.matchMedia("(min-width: 1200px)").matches) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const center = wrap.querySelector<HTMLElement>(".b3-study-center");
      if (!center || center.scrollHeight <= center.clientHeight) return;
      let el = e.target instanceof Element ? e.target : null;
      while (el && el !== wrap.parentElement) {
        const oy = getComputedStyle(el).overflowY;
        if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) return;
        el = el.parentElement;
      }
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? center.clientHeight : 1;
      center.scrollTop += e.deltaY * unit;
      e.preventDefault();
    };
    wrap.addEventListener("wheel", onWheel, { passive: false });
    return () => wrap.removeEventListener("wheel", onWheel);
  }, []);

  const items = Children.toArray(children);
  const headIndex = items.findIndex(
    (child) =>
      typeof child === "object" &&
      child !== null &&
      "props" in child &&
      (child as { props?: { className?: unknown } }).props?.className === "chapter-head",
  );
  const moved = wide && slot && headIndex >= 0;

  return (
    <ChapterStudyProvider initialSceneId={data.scenes[0]?.id ?? null} initialTab={defaultTab}>
      <div className="b3-study-wrap" ref={wrapRef}>
        <StudyTopBar
          back={back}
          bookName={data.bookName}
          chapter={data.chapter}
          lastChapter={data.lastChapter}
          headingSlot={setSlot}
        />
        <PhoneCompanionBarAndSheet data={data} />
        <div className="b3-study-shell">
          <StudyLeftRail data={data} back={back} />
          <div className="b3-study-center">
            {moved ? items.filter((_, i) => i !== headIndex) : children}
          </div>
          <StudyRightRail data={data} />
        </div>
        {moved ? createPortal(items[headIndex], slot) : null}
      </div>
    </ChapterStudyProvider>
  );
}
