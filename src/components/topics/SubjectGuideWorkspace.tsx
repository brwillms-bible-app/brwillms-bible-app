"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FEATURED_SUBJECT_CHIPS,
  FEATURED_SUBJECT_GROUPS,
  type ResolvedTopicDetail,
  type ResolvedTopicVerse,
  type TopicSummary,
} from "@/lib/topics/types";
import type { TopicNote } from "@/lib/topics/notes";
import { TopicNoteMarker } from "@/components/topics/TopicNoteMarker";
import { ExpandMark } from "@/components/ExpandMark";
import type { ChapterContextData } from "@/lib/scripture/chapterContext";

function firstVerseOf(topic: ResolvedTopicDetail): ResolvedTopicVerse | undefined {
  if (topic.topLayer?.refs?.length) return topic.topLayer.refs[0];
  for (const st of topic.subtopics) {
    if (st.refs.length > 0) return st.refs[0];
  }
  return undefined;
}

function Markers({ numbers, anchorId, notes }: { numbers?: number[]; anchorId?: string; notes: TopicNote[] }) {
  if (!numbers || numbers.length === 0) return null;
  return (
    <span id={anchorId} className="topic-note-markers">
      {numbers.map((n) => {
        const note = notes.find((x) => x.n === n);
        return note ? <TopicNoteMarker key={n} n={n} text={note.text} noteId={note.id} /> : null;
      })}
    </span>
  );
}

const CHIP_LABEL_BY_SLUG = new Map(FEATURED_SUBJECT_CHIPS.map((c) => [c.slug, c.label]));

export function SubjectGuideWorkspace({
  initialTopic,
  initialChapter,
  hideHeading = false,
}: {
  initialTopic: ResolvedTopicDetail;
  initialChapter: ChapterContextData | null;
  hideHeading?: boolean;
}) {
  const [topic, setTopic] = useState<ResolvedTopicDetail>(initialTopic);
  const [loadingTopic, setLoadingTopic] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TopicSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  const initialFirst = useMemo(() => firstVerseOf(initialTopic), [initialTopic]);
  const [activeVerse, setActiveVerse] = useState<ResolvedTopicVerse | undefined>(initialFirst);
  const [chapterData, setChapterData] = useState<ChapterContextData | null>(initialChapter);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const contextRef = useRef<HTMLElement | null>(null);

  const notes = topic.notes ?? [];

  // Live topic search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/topics?q=" + encodeURIComponent(q) + "&limit=12", {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as { topics?: TopicSummary[] };
        setSearchResults(json.topics ?? []);
      } catch {
        // Ignore aborted requests
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery]);

  const loadChapterForVerse = async (v: ResolvedTopicVerse, scrollMobile = false) => {
    setActiveVerse(v);
    if (scrollMobile && typeof window !== "undefined" && window.innerWidth < 1200) {
      window.setTimeout(() => {
        contextRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    }
    if (chapterData && chapterData.bookSlug === v.bookSlug && chapterData.chapter === v.ref.c) {
      return;
    }
    setLoadingChapter(true);
    try {
      const res = await fetch(
        "/api/chapter-context?book=" + encodeURIComponent(v.bookSlug) + "&chapter=" + String(v.ref.c),
      );
      if (res.ok) {
        const data = (await res.json()) as ChapterContextData;
        setChapterData(data);
      }
    } catch {
      // Keep previous chapter if fetch fails
    } finally {
      setLoadingChapter(false);
    }
  };

  const selectTopicSlug = async (slug: string) => {
    if (slug === topic.slug) {
      setMobileRailOpen(false);
      return;
    }
    setLoadingTopic(true);
    setMobileRailOpen(false);
    try {
      const res = await fetch("/api/topics/" + encodeURIComponent(slug) + "?maxRefs=all");
      if (!res.ok) return;
      const next = (await res.json()) as ResolvedTopicDetail;
      setTopic(next);
      if (typeof window !== "undefined") {
        window.history.replaceState(window.history.state, "", "/topics/" + next.slug + window.location.search);
      }
      const nextFirst = firstVerseOf(next);
      if (nextFirst) {
        void loadChapterForVerse(nextFirst, false);
      } else {
        setActiveVerse(undefined);
      }
    } catch {
      // Ignore network errors
    } finally {
      setLoadingTopic(false);
    }
  };

  const isHighlightedVerse = (verseNum: number) => {
    if (!activeVerse || !chapterData) return false;
    if (activeVerse.bookSlug !== chapterData.bookSlug || activeVerse.ref.c !== chapterData.chapter) return false;
    const start = activeVerse.ref.vs ?? 1;
    const end = activeVerse.ref.ve ?? activeVerse.ref.vs ?? start;
    return verseNum >= start && verseNum <= end;
  };

  const renderVerseCard = (v: ResolvedTopicVerse, key: string, startHere?: boolean) => {
    const isSelected = activeVerse?.label === v.label && activeVerse?.bookSlug === v.bookSlug;
    return (
      <li
        key={key}
        className={
          "topic-verse-card ws-topic-verse" +
          (v.isOpenBook ? " is-open-book" : " is-coming-soon") +
          (isSelected ? " is-selected" : "")
        }
        data-testid={startHere ? "topic-start-here-verse" : v.isOpenBook ? "topic-verse-open" : "topic-verse-coming-soon"}
      >
        <button
          type="button"
          className="ws-topic-verse-btn"
          aria-pressed={isSelected}
          onClick={() => void loadChapterForVerse(v, true)}
        >
          <div className="topic-verse-head">
            <span className="topic-verse-ref-wrap">
              <span className="topic-verse-ref">{v.label}</span>
            </span>
            <span className={"ws-verse-context-cue" + (isSelected ? " is-active" : "")}>
              {isSelected ? "Reading chapter →" : "Read in chapter"}
            </span>
          </div>
          {v.text ? <p className="topic-verse-text">{v.text}</p> : null}
          {v.contextNote ? (
            <p className="topic-context-note" data-testid="topic-context-note">
              {v.contextNote}
            </p>
          ) : null}
        </button>
        {v.noteNumbers?.length ? (
          <div className="ws-verse-markers-row">
            <Markers numbers={v.noteNumbers} anchorId={v.anchorId} notes={notes} />
          </div>
        ) : null}
      </li>
    );
  };

  return (
    <div className="ws-shell ws-topics" data-testid="topics-workspace">
      <div className="ws-mobile-picker-bar">
        <button
          type="button"
          className="ws-mobile-picker-btn"
          aria-expanded={mobileRailOpen}
          onClick={() => setMobileRailOpen((v) => !v)}
          data-testid="topics-mobile-picker-toggle"
        >
          <span>
            <strong>{topic.title}</strong>
            <span className="ws-mobile-picker-sub"> · Subject Guide</span>
          </span>
          <span aria-hidden="true">{mobileRailOpen ? "Close ▲" : "Browse subjects ▾"}</span>
        </button>
      </div>

      <div className="ws-grid ws-grid-3col">
        {/* Left rail: searchable Subjects & Feelings */}
        <aside
          className={"ws-rail ws-topics-rail" + (mobileRailOpen ? " is-mobile-open" : "")}
          aria-label="Browse Bible subjects"
          data-testid="topics-rail"
        >
          <div className="ws-rail-controls">
            <label className="sr-only" htmlFor="topics-rail-search">Search 5,000+ Bible subjects</label>
            <input
              id="topics-rail-search"
              type="search"
              className="ws-search-input"
              placeholder="Search 5,000+ subjects…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="topics-search-input"
            />
            <div className="ws-filter-pills pt-jump-pills" role="group" aria-label="Jump to a subject group" data-testid="topics-jump-pills">
              {FEATURED_SUBJECT_GROUPS.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  className="ws-filter-pill"
                  onClick={() => {
                    const el = document.getElementById("topic-group-" + group.id);
                    if (el instanceof HTMLDetailsElement) el.open = true;
                    el?.scrollIntoView({ block: "nearest" });
                  }}
                >
                  {group.heading}
                </button>
              ))}
            </div>
          </div>

          <div className="ws-rail-list">
            {searchQuery.trim() ? (
              <div className="ws-rail-group">
                <h2 className="ws-rail-group-title">
                  <span>{searching ? "Searching…" : "Matching subjects"}</span>
                  <span className="ws-rail-count">{searchResults.length}</span>
                </h2>
                {searchResults.length === 0 && !searching ? (
                  <p className="ws-empty">No subjects match “{searchQuery}”.</p>
                ) : (
                  <ul className="ws-rail-items">
                    {searchResults.map((item) => (
                      <li key={item.slug}>
                        <button
                          type="button"
                          className={"ws-rail-item" + (topic.slug === item.slug ? " is-active" : "")}
                          onClick={() => void selectTopicSlug(item.slug)}
                        >
                          <span className="ws-rail-item-title">{item.title}</span>
                          <span className="ws-rail-item-sub">{item.refCount} references</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              FEATURED_SUBJECT_GROUPS.map((group) => (
                <details key={group.id} className="ws-rail-group pt-list-group" id={"topic-group-" + group.id}>
                  <summary className="ws-rail-group-title pt-list-summary">
                    <span>{group.heading}</span>
                    <ExpandMark />
                  </summary>
                  <ul className="ws-rail-items">
                    {group.slugs.map((s) => {
                      const label = CHIP_LABEL_BY_SLUG.get(s) ?? s;
                      const isActive = topic.slug === s;
                      return (
                        <li key={s}>
                          <button
                            type="button"
                            className={"ws-rail-item" + (isActive ? " is-active" : "")}
                            aria-current={isActive ? "true" : undefined}
                            data-testid={"topic-rail-" + s}
                            onClick={() => void selectTopicSlug(s)}
                          >
                            <span className="ws-rail-item-title">{label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ))
            )}
          </div>
        </aside>

        {/* Center pane: Subject header, Key verses, Deep study, Study notes */}
        <section
          className={"ws-stage ws-topics-main" + (loadingTopic ? " is-loading" : "")}
          aria-label="Subject verses and study"
          data-testid="topics-main-stage"
        >
          {!hideHeading ? (
            <header className="ws-topic-header">
              <p className="home-hero-eyebrow">Subject Guide</p>
              <h1 className="topic-title" data-testid="topic-title">
                {topic.title}
              </h1>
            </header>
          ) : null}

          {!topic.openBibleOnly ? (
            <p className="topic-summary" data-testid="topic-summary">
              {topic.redirectedFrom ? (
                <>Showing cross-referenced entry for <strong>{topic.redirectedFrom}</strong>. </>
              ) : null}
              {topic.refCount} Scripture reference{topic.refCount === 1 ? "" : "s"}. Tap any verse to read its full chapter in place.
            </p>
          ) : (
            <p className="topic-summary" data-testid="topic-summary">
              Key Scripture passages for {topic.title}. Tap any verse to read its full chapter in place.
            </p>
          )}

          <button
            type="button"
            className="pt-browse-subjects"
            data-testid="topics-browse-jump"
            onClick={() => {
              const rail = document.querySelector(".topic-page .ws-topics-rail");
              rail?.scrollIntoView({ block: "start" });
              const input = document.getElementById("topics-rail-search");
              if (input instanceof HTMLInputElement) input.focus({ preventScroll: true });
            }}
          >
            Browse or search subjects
          </button>

          {topic.seeAlso.length > 0 ? (
            <div className="ws-related-row" aria-label="Related subjects">
              <span className="ws-related-label">Related subjects:</span>
              <div className="ws-related-pills">
                {topic.seeAlso.slice(0, 8).map((rel) => (
                  <button
                    key={rel.slug}
                    type="button"
                    className="ws-related-pill"
                    onClick={() => void selectTopicSlug(rel.slug)}
                  >
                    {rel.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {topic.topLayer && topic.topLayer.refs.length > 0 ? (
            <section className="topic-start-here" aria-labelledby="topic-start-here-title" data-testid="topic-start-here">
              <h2 id="topic-start-here-title" className="topic-start-here-title">
                {topic.topLayer.title}
              </h2>
              <p className="topic-start-here-intro">{topic.topLayer.intro}</p>
              <ul className="topic-verse-list">
                {topic.topLayer.refs.map((v, i) => renderVerseCard(v, "top-" + v.label + "-" + i, true))}
              </ul>
              <p className="topic-context-reminder" data-testid="topic-context-reminder">
                Tap any verse to read it in its full chapter.
              </p>
            </section>
          ) : null}

          {topic.subtopics.length > 0 ? (
            <>
              <h2 className="topic-index-title" data-testid="topic-index-title">
                Deep study
              </h2>
              <div className="topic-subtopics" data-testid="topic-subtopics">
                {topic.subtopics.map((st, idx) => (
                  <section key={st.label + "-" + idx} className="topic-subtopic" data-testid="topic-subtopic">
                    <h3 className="topic-subtopic-title" id={st.noteNumbers?.length ? undefined : st.anchorId}>
                      {st.label}
                      <Markers numbers={st.noteNumbers} anchorId={st.anchorId} notes={notes} />
                    </h3>
                    <ul className="topic-verse-list">
                      {st.refs.map((v, vi) => renderVerseCard(v, v.bookSlug + "-" + v.label + "-" + vi, false))}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          ) : null}

          {notes.length > 0 ? (
            <section className="topic-notes" aria-labelledby="topic-notes-title" data-testid="topic-notes">
              <h2 id="topic-notes-title" className="topic-notes-title">
                Study notes
              </h2>
              <ol className="topic-notes-list">
                {notes.map((note) => (
                  <li key={note.id} id={note.id} className="topic-note-item" data-testid={"topic-note-" + note.n}>
                    <p>{note.text}</p>
                    <a href={"#" + note.backId} className="topic-note-back">
                      {note.backLabel} ↑
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </section>

        {/* Right pane: Live Full-Chapter Context Reader */}
        <aside
          ref={contextRef}
          className="ws-context-pane"
          aria-label="Full chapter context"
          data-testid="topics-chapter-context"
        >
          <div className="ws-context-head">
            <div>
              <p className="ws-eyebrow">Full Chapter Context</p>
              <h2 className="ws-context-title">
                {chapterData
                  ? chapterData.bookName + " " + String(chapterData.chapter)
                  : activeVerse
                    ? activeVerse.label
                    : "Select a verse"}
              </h2>
            </div>
            {activeVerse ? (
              <Link
                href={activeVerse.href}
                className="ws-action-link ws-context-open-btn"
                data-testid="topics-open-study-dashboard"
              >
                Open Chapter Study →
              </Link>
            ) : null}
          </div>

          {activeVerse ? (
            <p className="ws-context-focus-note">
              Highlighting <strong>{activeVerse.label}</strong> in its full chapter so you see the verses before and after.
            </p>
          ) : null}

          <div className="ws-context-verses" data-testid="topics-chapter-verses">
            {loadingChapter ? (
              <p className="ws-empty">Loading chapter…</p>
            ) : chapterData && chapterData.verses.length > 0 ? (
              <ol className="ws-chapter-list">
                {chapterData.verses.map((v) => {
                  const hi = isHighlightedVerse(v.verse);
                  return (
                    <li key={v.verse} className={"ws-chapter-verse" + (hi ? " is-highlighted" : "")}>
                      <sup className="ws-verse-num">{v.verse}</sup>
                      <span>{v.text}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="ws-empty">
                Tap any verse to read its full chapter right here.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
