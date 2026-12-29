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
      <p className="reader-left-title" data-testid="reader-left-title">
        <b>
          {data.bookName} {data.chapter}
        </b>
        <span>
          Ch. {data.chapter} of {data.lastChapter}
        </span>
      </p>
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

      {data.about ? (
        <section className="reader-about" data-testid="reader-about" aria-labelledby="reader-about-title">
          <h2 id="reader-about-title" className="reader-fill-label">
            About {data.bookName} {data.chapter}
          </h2>
          <p className="reader-about-text">{data.about.text}</p>
          <dl className="reader-about-meta">
            <dt>Scenes</dt>
            <dd>
              {data.about.sceneCount} painted scene{data.about.sceneCount === 1 ? "" : "s"}
            </dd>
            {data.about.people.length > 0 ? (
              <>
                <dt>Key people</dt>
                <dd>{data.about.people.join(" · ")}</dd>
              </>
            ) : null}
          </dl>
        </section>
      ) : null}

      <LaterInBook data={data} />
      <LeftPanelFit />

      <nav className="wide-reader-prevnext" aria-label="Previous and next chapter" data-testid="wide-reader-prevnext">
        {data.chapter > 1 ? (
          <Link href={data.baseHref + "/" + (data.chapter - 1) + data.fromSuffix} className="wide-reader-step">
            ← {data.bookName} {data.chapter - 1}
          </Link>
        ) : (
          <Link href={data.baseHref} className="wide-reader-step">
            ← {data.bookName}
          </Link>
        )}
        {data.chapter < data.lastChapter ? (
          <Link href={data.baseHref + "/" + (data.chapter + 1) + data.fromSuffix} className="wide-reader-step">
            {data.bookName} {data.chapter + 1} →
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


/**
 * Wide reader left panel: "Later in <Book>" scene cards that fill the space under the chapter
 * controls on tall / rotated monitors. Scenes already listed under Coming up are left out.
 */
function itemsObserve(list: HTMLOListElement, ro: ResizeObserver) {
  list.querySelectorAll("li").forEach((el) => ro.observe(el));
}

function LaterInBook({ data }: { data: ChapterStudyData }) {
  const { activeSceneId } = useChapterStudy();
  const listRef = useRef<HTMLOListElement>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const idx = Math.max(0, data.scenes.findIndex((s) => s.id === activeSceneId));
  const after = [
    ...data.scenes.slice(idx + 1).map((s) => ({
      id: s.id,
      title: s.title,
      rangeLabel: s.rangeLabel,
      thumbnail: s.thumbnail,
      chapter: data.chapter,
      verse: s.beforeVerse,
    })),
    ...data.laterScenes,
  ];
  // Coming up (rotated monitors) shows the next three scenes after the active one.
  const comingUp = new Set(after.slice(0, 3).map((s) => s.id));
  const pool = after.filter((s) => !comingUp.has(s.id));
  const key = pool.map((s) => s.id).join("|");
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const fit = () => {
      const sectionEl = list.closest(".reader-later") as HTMLElement | null;
      sectionEl?.style.removeProperty("display");
      const items = Array.from(list.children) as HTMLElement[];
      items.forEach((el) => el.classList.remove("is-fit-hidden"));
      const box = list.getBoundingClientRect();
      const nav = list.closest(".b3-study-left")?.querySelector(".wide-reader-prevnext");
      const left = list.closest(".b3-study-left");
      const limit = Math.min(
        box.bottom,
        nav ? nav.getBoundingClientRect().top - 6 : box.bottom,
        left ? left.getBoundingClientRect().bottom : box.bottom,
      );
      const next: string[] = [];
      for (const el of items) {
        if (el.getBoundingClientRect().bottom > limit + 1) {
          el.classList.add("is-fit-hidden");
          next.push(el.dataset.sceneId ?? "");
        }
      }
      setHidden((prev) => (prev.join("|") === next.join("|") ? prev : next));
      const section = list.closest(".reader-later") as HTMLElement | null;
      const listBox = list.getBoundingClientRect();
      for (const el of items) {
        if (el.classList.contains("is-fit-hidden")) continue;
        const r = el.getBoundingClientRect();
        if (r.height > 0 && (r.bottom > listBox.bottom + 1 || r.bottom > limit + 1 || list.clientHeight + 1 < r.height)) {
          el.classList.add("is-fit-hidden");
        }
      }
      const shown = items.filter((el) => !el.classList.contains("is-fit-hidden") && el.getBoundingClientRect().height > 20);
      if (section) {
        if (shown.length === 0 || list.clientHeight < 48) section.style.setProperty("display", "none", "important");
        else section.style.removeProperty("display");
      }
    };
    fit();
    const raf = requestAnimationFrame(fit);
    const t1 = window.setTimeout(fit, 120);
    const t2 = window.setTimeout(fit, 500);
    const ro = new ResizeObserver(fit);
    ro.observe(list);
    if (list.parentElement) ro.observe(list.parentElement);
    list.querySelectorAll("img").forEach((img) => {
      if (img.complete) fit();
      else img.addEventListener("load", fit);
    });
    itemsObserve(list, ro);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [key]);
  if (pool.length === 0) return null;
  return (
    <section className="reader-later" data-testid="reader-later" aria-label={"Later in " + data.bookName}>
      <h2 className="reader-fill-label">Later in {data.bookName}</h2>
      <ol className="reader-later-list" ref={listRef}>
        {pool.map((s) => (
          <li key={s.id} data-scene-id={s.id} hidden={hidden.includes(s.id) || undefined}>
            <Link
              href={data.baseHref + "/" + s.chapter + data.fromSuffix + "#v" + s.verse}
              className="reader-later-card"
            >
              <span className="reader-later-art">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.thumbnail} srcSet={artSrcSet(s.thumbnail)} sizes="240px" alt="" loading="lazy" decoding="async" />
              </span>
              <span className="reader-later-copy">
                <b>{s.title}</b>
                <small>{s.rangeLabel}</small>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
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

        {activeScene.keyVerse ? (
          <div className="reader-key-verse" data-testid="reader-key-verse">
            <strong className="b3-note-label">Key verse</strong>
            <small>{activeScene.keyVerse.ref}</small>
            <p>{activeScene.keyVerse.text}</p>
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
      <ComingUp
        data={data}
        activeIdx={activeIdx}
        nextInChapter={nextScene}
      />
    </div>
  );
}


/**
 * Scene panel filler. Landscape wide: the next scene in this chapter (or the next scene in the
 * book). Rotated / portrait-tall monitors: a "Coming up" strip of the next three scenes.
 */
function ComingUp({
  data,
  activeIdx,
  nextInChapter,
}: {
  data: ChapterStudyData;
  activeIdx: number;
  nextInChapter: InlineSceneHeadingLike | null;
}) {
  const { selectScene } = useChapterStudy();
  type Card = { id: string; title: string; rangeLabel: string; thumbnail: string; chapter: number; verse: number };
  const after: Card[] = [
    ...data.scenes.slice(activeIdx + 1).map((s) => ({
      id: s.id,
      title: s.title,
      rangeLabel: s.rangeLabel,
      thumbnail: s.thumbnail,
      chapter: data.chapter,
      verse: s.beforeVerse,
    })),
    ...data.laterScenes,
  ];
  if (after.length === 0) return null;
  const landscape: Card | null = nextInChapter
    ? {
        id: nextInChapter.id,
        title: nextInChapter.title,
        rangeLabel: nextInChapter.rangeLabel,
        thumbnail: nextInChapter.thumbnail,
        chapter: data.chapter,
        verse: nextInChapter.beforeVerse,
      }
    : after[0];
  const landscapeLabel = nextInChapter ? "Next scene in this chapter" : "Next in " + data.bookName;
  const open = (card: Card) => {
    if (card.chapter === data.chapter) {
      selectScene(card.id, { openTab: "art" });
      const el = document.getElementById("v" + card.verse);
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  };
  const cardBody = (card: Card) => (
    <>
      <span className="reader-up-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.thumbnail} srcSet={artSrcSet(card.thumbnail)} sizes="280px" alt="" loading="lazy" decoding="async" />
      </span>
      <span className="reader-up-copy">
        <b>{card.title}</b>
        <small>{card.rangeLabel}</small>
      </span>
    </>
  );
  const wrap = (card: Card, cls: string) =>
    card.chapter === data.chapter ? (
      <button type="button" className={cls} onClick={() => open(card)} data-scene-id={card.id}>
        {cardBody(card)}
      </button>
    ) : (
      <Link href={data.baseHref + "/" + card.chapter + data.fromSuffix + "#v" + card.verse} className={cls} data-scene-id={card.id}>
        {cardBody(card)}
      </Link>
    );
  return (
    <div className="reader-coming" data-testid="reader-coming">
      {landscape ? (
        <div className="reader-next-landscape">
          <h4 className="reader-fill-label">{landscapeLabel}</h4>
          {wrap(landscape, "reader-next-card")}
        </div>
      ) : null}
      <div className="reader-coming-tall">
        <h4 className="reader-fill-label">Coming up</h4>
        <div className="reader-coming-list">
          {after.slice(0, 3).map((card) => (
            <div key={card.id} className="reader-coming-item">
              {wrap(card, "reader-up-card")}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

type InlineSceneHeadingLike = ChapterStudyData["scenes"][number];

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


/** Hide the left About block when it would push Previous/Next or the study views past the panel bottom. */
function LeftPanelFit() {
  useEffect(() => {
    const left = document.querySelector(".chapter-page .b3-study-left");
    if (!left) return;
    const about = left.querySelector(".reader-about") as HTMLElement | null;
    const fit = () => {
      if (!about) return;
      about.style.removeProperty("display");
      const limit = left.getBoundingClientRect().bottom + 1;
      const nav = left.querySelector(".wide-reader-prevnext");
      const views = left.querySelector(".wide-reader-views");
      const overflow =
        (nav && nav.getBoundingClientRect().bottom > limit) ||
        (views && views.getBoundingClientRect().bottom > limit);
      if (overflow) about.style.setProperty("display", "none", "important");
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(left);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      about?.style.removeProperty("display");
    };
  });
  return null;
}
