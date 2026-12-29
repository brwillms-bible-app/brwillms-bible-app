"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { artSrcSet } from "@/lib/artSrcSet";
import { homePaintingStrip, MEET_JESUS_STEPS } from "@/lib/meetJesusRail";
import { useMeetJesusHome } from "@/components/useMeetJesusHome";
import { homeStoryTarget } from "@/lib/homeStoryReader";
import { useMeetJesusPlaylist } from "@/components/useMeetJesusPlaylist";
import { OT_BOOKS } from "@/lib/otBooks";
import { NT_BOOKS } from "@/lib/ntBooks";
import { BOOKS } from "@/lib/bible/books";
import { FEELING_STATES } from "@/lib/feelingFinder/states";
import { HomeContinueCard, useContinueChoice } from "@/components/ContinueCard";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { HomeVerseCard } from "@/components/HomeVerseCard";
import { TodayReadingCard } from "@/components/plans/TodayReadingCard";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { FALLBACK_FIRST_SCENE, type ActiveBook } from "@/lib/activeBook";
import { BookSwitcherTrigger } from "@/components/book/BookSwitcher";
import { jumpBooks, jumpHref } from "@/lib/verseJump";
import { HomeWideBand, HomeWideStartCard, useHomeWideView } from "@/components/HomeWideStates";
import { HomeTallShelf } from "@/components/HomeTallShelf";
import { withReadFrom } from "@/lib/readBack";

interface PickerBook {
  slug: string;
  name: string;
  section: string;
  synopsis: string;
  testament: "ot" | "nt";
  chapters: number;
}

function chapterCountFor(name: string): number {
  const canonical = name === "Psalms" ? "Psalm" : name;
  const found = BOOKS.find(
    (b) => b.name.toLowerCase() === canonical.toLowerCase() || b.name.toLowerCase() === name.toLowerCase(),
  );
  return found?.chapterVerses.length ?? 1;
}

const ALL_PICKER_BOOKS: PickerBook[] = [
  ...OT_BOOKS.map((b) => ({
    slug: b.slug,
    name: b.name,
    section: b.section,
    synopsis: b.synopsis,
    testament: "ot" as const,
    chapters: chapterCountFor(b.name),
  })),
  ...NT_BOOKS.map((b) => ({
    slug: b.slug,
    name: b.name,
    section: b.section,
    synopsis: b.synopsis,
    testament: "nt" as const,
    chapters: chapterCountFor(b.name),
  })),
];

const FEATURED_FEELING_IDS = [
  "anxious",
  "grief",
  "lonely",
  "tired",
  "guidance",
  "grateful",
  "hopeless",
  "afraid",
];

export function HomeCommandCenter({ book, dailySlot, progressSlot }: { book: ActiveBook; dailySlot?: ReactNode; progressSlot?: ReactNode }) {
  const allScenes = useMemo(() => homePaintingStrip(), []);
  const wideView = useHomeWideView();
  const mj = useMeetJesusHome();
  const playlist = useMeetJesusPlaylist();
  const inPlaylist = playlist.started && !playlist.allDone;
  // Meet Jesus progress (Barry, Dec 21, 2026): unfinished stories lead; once all seven are finished the
  // "Meet Jesus · 7 stories" card goes away and the daily workspace takes the row.
  const scenes = useMemo(() => {
    if (mj.untouched) return allScenes;
    const done = new Set(mj.doneIds);
    return [...allScenes.filter((s) => !done.has(s.id)), ...allScenes.filter((s) => done.has(s.id))];
  }, [allScenes, mj.untouched, mj.doneIds]);
  const [pickedSceneId, setPickedSceneId] = useState<string | null>(null);
  const activeSceneIdx = Math.max(0, scenes.findIndex((s) => s.id === pickedSceneId));
  const setActiveSceneIdx = (idx: number) => setPickedSceneId(scenes[idx]?.id ?? null);
  const activeScene = scenes[activeSceneIdx] ?? scenes[0];

  const [testament, setTestament] = useState<"ot" | "nt">("ot");
  const [testamentPicked, setTestamentPicked] = useState(false);
  const [tallWide, setTallWide] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedSlug, setSelectedSlug] = useState<string>("genesis");
  const gotoBooks = useMemo(() => jumpBooks([...OT_BOOKS.map((b) => b.slug), ...NT_BOOKS.map((b) => b.slug)]), []);
  const [gotoTestament, setGotoTestament] = useState<"ot" | "nt">("ot");
  const [gotoSlug, setGotoSlug] = useState("");
  const [gotoChapter, setGotoChapter] = useState("");
  const [gotoVerse, setGotoVerse] = useState("");
  const [gotoWideLabels, setGotoWideLabels] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1500px)");
    const sync = () => setGotoWideLabels(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const gotoChoices = gotoBooks.filter((b) => (gotoTestament === "ot" ? b.number <= 39 : b.number > 39));
  const gotoBook = gotoChoices.find((b) => b.slug === gotoSlug);
  const gotoChapterCount = gotoBook?.chapterVerses.length ?? 0;
  const gotoVerseCount = gotoBook && gotoChapter ? (gotoBook.chapterVerses[Number(gotoChapter) - 1] ?? 0) : 0;

  const featuredFeelings = useMemo(() => {
    const picked = FEATURED_FEELING_IDS.map((id) => FEELING_STATES.find((s) => s.id === id)).filter(
      (s): s is (typeof FEELING_STATES)[number] => Boolean(s),
    );
    return picked.length >= 4 ? picked : FEELING_STATES.slice(0, 6);
  }, []);
  const [activeFeelingId, setActiveFeelingId] = useState<string>(featuredFeelings[0]?.id ?? "grief");
  const activeFeeling =
    featuredFeelings.find((f) => f.id === activeFeelingId) ?? featuredFeelings[0];

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      return ALL_PICKER_BOOKS.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.section.toLowerCase().includes(q) ||
          (q.includes("song of songs") && b.slug === "song-of-solomon") ||
          (q.includes("canticles") && b.slug === "song-of-solomon"),
      );
    }
    if (tallWide && !testamentPicked) return ALL_PICKER_BOOKS;
    return ALL_PICKER_BOOKS.filter((b) => b.testament === testament);
  }, [query, testament, tallWide, testamentPicked]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1800px) and (min-height: 1000px)");
    const sync = () => setTallWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const selectedBook =
    ALL_PICKER_BOOKS.find((b) => b.slug === selectedSlug) ??
    filteredBooks[0] ??
    ALL_PICKER_BOOKS[0];

  const previewChapters = useMemo(() => {
    const total = selectedBook.chapters;
    return Array.from({ length: total }, (_, i) => i + 1);
  }, [selectedBook]);
  const bookListRef = useRef<HTMLDivElement>(null);
  const chapterGridRef = useRef<HTMLDivElement>(null);

  const { ready: planReady, todayReading } = useReadingPlan();
  const planActive =
    planReady &&
    (todayReading.kind === "today" ||
      todayReading.kind === "keep-reading" ||
      todayReading.kind === "finished");
  const continueChoice = useContinueChoice(book.firstScene ?? FALLBACK_FIRST_SCENE);

  const feelingPassage = activeFeeling?.passages[0];
  const feelingPassageHref = feelingPassage
    ? `/book/${feelingPassage.book.toLowerCase().replace(/^psalm$/, "psalms").replace(/\s+/g, "-")}/${feelingPassage.chapter}?from=home`
    : "/on-your-mind";


  useEffect(() => {
    const snapBooks = () => {
      const list = bookListRef.current;
      if (!list) return;
      if (window.innerWidth < 1200) {
        list.style.maxHeight = "";
        return;
      }
      list.style.maxHeight = "";
      const cssMax = getComputedStyle(list).maxHeight;
      const cap = cssMax.endsWith("px") ? parseFloat(cssMax) : Infinity;
      const pills = [...list.querySelectorAll<HTMLElement>(".b3-picker-book-pill")];
      if (!pills.length) return;
      const box = list.getBoundingClientRect();
      const card = list.closest(".b3-home-picker");
      const cardLimit = card ? card.getBoundingClientRect().bottom - 8 : box.bottom;
      const limit = Math.min(box.top + cap, cardLimit, box.bottom + 0.5);
      let lastFullBottom = box.top;
      let sliced = false;
      for (const pill of pills) {
        const r = pill.getBoundingClientRect();
        if (r.bottom <= limit + 0.5) lastFullBottom = Math.max(lastFullBottom, r.bottom);
        else if (r.top < limit - 0.5) sliced = true;
      }
      if (sliced) {
        const pad = parseFloat(getComputedStyle(list).paddingBottom) || 0;
        list.style.maxHeight = Math.max(0, lastFullBottom - box.top + pad) + "px";
      }
    };
    const snapChapters = () => {
      const grid = chapterGridRef.current;
      if (!grid) return;
      const pills = [...grid.querySelectorAll<HTMLElement>(".b3-picker-ch-pill")];
      const more = grid.querySelector<HTMLElement>(".b3-picker-ch-more");
      pills.forEach((el) => { el.hidden = false; el.style.display = ""; });
      if (more) { more.hidden = false; more.style.display = ""; more.style.display = ""; }
      if (window.innerWidth < 1200) return;
      const card = grid.closest(".b3-home-picker");
      if (!card) return;
      const preview = grid.parentElement;
      const previewLimit = preview ? preview.getBoundingClientRect().bottom - 4 : Infinity;
      const limit = Math.min(card.getBoundingClientRect().bottom - 8, previewLimit);
      const hidden: HTMLElement[] = [];
      for (const pill of pills) {
        const r = pill.getBoundingClientRect();
        if (r.bottom > limit + 0.5) {
          pill.hidden = true; pill.style.display = "none";
          hidden.push(pill);
        }
      }
      const visible = pills.filter((el) => !el.hidden);
      if (visible.length) {
        const lastTop = Math.max(...visible.map((el) => el.getBoundingClientRect().top));
        const row = pills.filter((el) => Math.abs(el.getBoundingClientRect().top - lastTop) < 2 || (el.hidden && false));
      }
      const shownNow = pills.filter((el) => !el.hidden);
      if (shownNow.length && shownNow.length < pills.length) {
        const tops = shownNow.map((el) => Math.round(el.offsetTop));
        const lastTop = Math.max(...tops);
        const rowMembers = pills.filter((el) => Math.round(el.offsetTop) === lastTop || (!el.hidden && Math.round(el.offsetTop) === lastTop));
        if (rowMembers.some((el) => el.hidden)) {
          for (const el of pills) {
            if (!el.hidden && Math.round(el.offsetTop) === lastTop) {
              el.hidden = true;
              el.style.display = "none";
            }
          }
        }
      }
      if (more) {
        const total = selectedBook.chapters;
        const shown = pills.filter((el) => !el.hidden).length;
        if (shown < total) {
          more.hidden = false; more.style.display = "";
          more.textContent = "+" + (total - shown) + " more";
          const mr = more.getBoundingClientRect();
          if (mr.bottom > limit + 0.5 && shown > 0) {
            const last = pills.filter((el) => !el.hidden).pop();
            if (last) { last.hidden = true; last.style.display = "none"; }
            const shown2 = pills.filter((el) => !el.hidden).length;
            more.textContent = "+" + (total - shown2) + " more";
          }
        } else {
          more.hidden = true; more.style.display = "none";
        }
      }
    };
    const run = () => { snapBooks(); snapChapters(); snapBooks(); };
    run();
    const ro = new ResizeObserver(run);
    if (bookListRef.current) ro.observe(bookListRef.current);
    const picker = document.querySelector(".b3-home-picker");
    if (picker) ro.observe(picker);
    window.addEventListener("resize", run);
    return () => { ro.disconnect(); window.removeEventListener("resize", run); };
  }, [selectedBook, filteredBooks, testament, query]);

  // Wide left-bar Home (Barry, Dec 29, 2026): the main painting follows the reader state.
  const stageScene = (() => {
    if (pickedSceneId) return activeScene;
    if (wideView.state === "plan") return null;
    if (wideView.state === "finished") return allScenes.find((s) => s.id === "the-empty-tomb") ?? activeScene;
    if (wideView.state === "new") return allScenes.find((s) => s.id === "the-woman-at-the-well") ?? activeScene;
    return allScenes.find((s) => s.id === wideView.currentStoryId) ?? activeScene;
  })();
  const planStage = wideView.state === "plan" && !pickedSceneId ? wideView.plan : null;

  return (
    <div className="b3-home-cc" data-testid="home-command-center" data-reader-state={wideView.state}>
      {/* Row 1: Daily Workspace + Interactive Painted Story Switcher */}
      <section className={"b3-home-row-top" + (mj.allDone ? " is-meet-jesus-done" : "") + (inPlaylist ? " is-playlist-started" : "")} aria-label="Daily workspace">
        {/* Left: Continue Reading / Today's Plan + Verse of the Day */}
        <div className="b3-home-dashboard">
        <div className="b3-home-card b3-home-daily">
          <div className="b3-home-card-head">
            <span className="b3-home-eyebrow">Your Daily Workspace</span>
            <h2 className="b3-home-heading">Walk through Scripture at your own pace</h2>
          </div>

          <div className="hw-start-slot"><HomeWideStartCard view={wideView} /></div>
          <div className="hw-legacy-slot">{dailySlot ?? (
            <>
              <ContinueListeningBar />
              {planActive ? (
                <div className="b3-home-resume" data-testid="home-today">
                  <TodayReadingCard />
                </div>
              ) : continueChoice.kind !== "start" && book.firstScene ? (
                <div className="b3-home-resume" data-testid="home-continue">
                  <HomeContinueCard fallback={book.firstScene} />
                </div>
              ) : (
                <div className="b3-home-start-box" data-testid="home-hero">
                  <p className="b3-home-lead">
                    Open any chapter in the Study Dashboard—read Scripture beside live paintings, interactive maps,
                    people, historical witnesses, and quick quizzes.
                  </p>
                  <div className="b3-home-cta-row">
                    <Link href="/book/genesis/1?from=home" className="b3-btn-primary">
                      Open Genesis 1
                    </Link>
                    <Link href="/plans" className="b3-btn-secondary">
                      Start a Reading Plan
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}
          {progressSlot ? <div className="b3-home-progress-slot">{progressSlot}</div> : null}
          <div className="b3-home-today-fill" data-testid="home-today-fill">
            {planActive && todayReading.plan ? (
              <>
                <span className="b3-home-eyebrow">{todayReading.kind === "keep-reading" ? "Keep reading" : "Today's reading"}</span>
                <p className="b3-home-today-fill-title">{todayReading.day?.title ?? todayReading.plan.title}</p>
                <p>{todayReading.plan.title}{todayReading.dayNumber != null ? " · Day " + todayReading.dayNumber : ""}{todayReading.total ? " · " + todayReading.completedCount + " of " + todayReading.total + " done" : ""}</p>
                <Link href="/plans" className="b3-btn-secondary">Open today's reading</Link>
              </>
            ) : (
              <>
                <span className="b3-home-eyebrow">Begin here</span>
                <p>No reading plan yet. Start with one of these, or choose a plan.</p>
                <div className="b3-home-today-fill-links">
                  <Link href="/book/genesis/1?from=home"><strong>Genesis 1</strong><span>In the beginning</span></Link>
                  <Link href="/book/psalms/23?from=home"><strong>Psalm 23</strong><span>The Lord is my shepherd</span></Link>
                  <Link href="/book/john/1?from=home"><strong>John 1</strong><span>The Word became flesh</span></Link>
                  <Link href="/book/ruth/1?from=home"><strong>Ruth 1</strong><span>Where you go, I will go</span></Link>
                </div>
                <Link href="/plans" className="b3-btn-secondary">Start a Reading Plan</Link>
              </>
            )}
          </div>
          </div>
        </div>

        <div className="b3-home-card b3-home-votd-card">
          <div className="b3-home-votd-wrap">
            <HomeVerseCard />
          </div>
        </div>
        {/* Right: Interactive "What's on your mind?" + Workspace Shortcuts */}
        <div className="b3-home-card b3-home-feelings">
          <div className="b3-oym-band">
          <div className="b3-home-card-head">
            <span className="b3-home-eyebrow">What's on your mind today</span>
            <h2 className="b3-home-heading">What&apos;s on your mind today?</h2>
          </div>

          <div className="b3-feeling-chips" role="tablist" aria-label="Choose how you feel">
            {featuredFeelings.map((state) => {
              const isSelected = state.id === activeFeeling?.id;
              return (
                <button
                  key={state.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={"b3-feeling-chip" + (isSelected ? " is-active" : "")}
                  onClick={() => setActiveFeelingId(state.id)}
                  data-testid={"home-feeling-" + state.id}
                >
                  {state.label}
                </button>
              );
            })}
          </div>
          </div>

          {activeFeeling && feelingPassage ? (
            <div className="b3-feeling-preview" data-testid="home-feeling-preview">
              <p className="b3-feeling-lead ff-leadin">{feelingPassage.leadIn}</p>
              <div className="b3-oym-rule" aria-hidden="true"></div>
              <blockquote className="b3-feeling-quote">
                &ldquo;{feelingPassage.verses.map((v) => v.text).join(" ")}&rdquo;
                <footer>— {feelingPassage.reference}</footer>
              </blockquote>
              <p className="b3-feeling-reflection">{activeFeeling.reflection}</p>
              {activeFeeling.passages.length > 1 ? (
                <ul className="b3-feeling-more">
                  {activeFeeling.passages.slice(1).map((passage) => (
                    <li key={passage.reference}>
                      <Link href={"/book/" + passage.book.toLowerCase().replace(/^psalm$/, "psalms").replace(/\s+/g, "-") + "/" + passage.chapter + "?from=home"}>
                        {passage.reference}
                      </Link>
                      <span>{passage.verses.map((v) => v.text).join(" ")}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="b3-oym-rule" aria-hidden="true"></div>
              <div className="b3-home-cta-row">
                <Link href={feelingPassageHref} className="b3-btn-secondary">
                  Read in context
                </Link>
                <Link href="/on-your-mind" className="b3-inline-action" data-testid="home-link-on-your-mind">
                  Full guide &amp; crisis care →
                </Link>
              </div>
            </div>
          ) : null}


        </div>
        <section className="b3-home-card b3-home-goto" aria-label="Go to a verse">
          <div className="b3-home-card-head">
            <h2 className="b3-home-heading">Go to a verse</h2>
          </div>
          <form className="b3-goto-row" onSubmit={(e) => {
            e.preventDefault();
            if (!gotoBook || !gotoChapter) return;
            const verse = gotoVerse ? Number(gotoVerse) : null;
            window.location.assign(withReadFrom(jumpHref(gotoBook, Number(gotoChapter), verse), "home"));
          }}>
            <div className="b3-goto-toggle" role="group" aria-label="Testament">
              <button type="button" className={"b3-picker-tab" + (gotoTestament === "ot" ? " is-active" : "")} aria-pressed={gotoTestament === "ot"} onClick={() => { setGotoTestament("ot"); setGotoSlug(""); setGotoChapter(""); setGotoVerse(""); }}><span className="b3-goto-full">Old Testament</span><span className="b3-goto-short">OT</span></button>
              <button type="button" className={"b3-picker-tab" + (gotoTestament === "nt" ? " is-active" : "")} aria-pressed={gotoTestament === "nt"} onClick={() => { setGotoTestament("nt"); setGotoSlug(""); setGotoChapter(""); setGotoVerse(""); }}><span className="b3-goto-full">New Testament</span><span className="b3-goto-short">NT</span></button>
            </div>
            <label className="b3-goto-field">
              <span>Book</span>
              <select aria-label="Book" value={gotoSlug} onChange={(e) => { setGotoSlug(e.target.value); setGotoChapter(""); setGotoVerse(""); }}>
                <option value="">Book</option>
                {gotoChoices.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}
              </select>
            </label>
            <label className="b3-goto-field">
              <span>Chapter</span>
              <select aria-label="Chapter" value={gotoChapter} disabled={!gotoBook} onChange={(e) => { setGotoChapter(e.target.value); setGotoVerse(""); }}>
                <option value="">Chapter</option>
                {Array.from({ length: gotoChapterCount }, (_, i) => <option key={i + 1} value={String(i + 1)}>{(gotoWideLabels ? "Chapter " : "Ch. ") + (i + 1)}</option>)}
              </select>
            </label>
            <label className="b3-goto-field">
              <span>Verse</span>
              <select aria-label="Verse" value={gotoVerse} disabled={!gotoChapter} onChange={(e) => setGotoVerse(e.target.value)}>
                <option value="">Whole chapter</option>
                {Array.from({ length: gotoVerseCount }, (_, i) => <option key={i + 1} value={String(i + 1)}>{(gotoWideLabels ? "Verse " : "Vs. ") + (i + 1)}</option>)}
              </select>
            </label>
            <button
              type="submit"
              className="b3-btn-primary b3-goto-go"
              disabled={!gotoBook || !gotoChapter}
            >
              Go
            </button>
          </form>
        </section>
        <HomeWideBand view={wideView} />
        </div>

        {/* Right: Live Interactive Painted Story Switcher */}
        {planStage ? (
          <div className="b3-home-card b3-home-story hw-plan-stage" data-testid="home-painting-strip" data-plan-stage="true">
            <div className="b3-home-card-head b3-home-story-head">
              <div>
                <span className="b3-home-eyebrow">{planStage.eyebrow}</span>
              </div>
              <span className="b3-home-story-progress">{planStage.progress}</span>
            </div>
            <div className="b3-home-stage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={planStage.image} srcSet={artSrcSet(planStage.image)} sizes="(min-width: 1200px) 1280px, 94vw" alt={"Illustration: " + planStage.title} className="b3-home-stage-img" />
            </div>
            <p className="b3-home-scene-caption"><strong>{planStage.title}</strong><span className="b3-home-scene-caption-ref">{planStage.passage}</span></p>
            <div className="b3-home-cta-row b3-home-story-actions">
              <Link href={planStage.href} className="b3-btn-primary">Read &amp; Listen</Link>
              <Link href={planStage.planHref} className="b3-btn-secondary">View plan →</Link>
            </div>
            <div className="b3-home-scene-picker hw-plan-pills" aria-label="Days in this plan">
              {planStage.pills.map((pill) => (
                <Link key={pill.label + pill.href} href={pill.href} className={"b3-home-scene-chip" + (pill.current ? " is-active" : "")}>
                  <span className="b3-home-scene-chip-label">{pill.done ? "✓ " : ""}{pill.label}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : stageScene ? (
          <div className="b3-home-card b3-home-story" data-testid="home-painting-strip">
            <div className="b3-home-card-head b3-home-story-head">
              <div>
                <span className="b3-home-eyebrow">Meet Jesus · 7 stories</span>
                <h2 className="b3-home-heading">{stageScene.title}</h2>
              </div>
              <span className="b3-home-story-ref">{stageScene.passage}</span>
              {wideView.state !== "new" ? <span className="b3-home-story-progress">{wideView.state === "finished" ? "7 of 7 finished" : wideView.doneCount + " of 7 finished"}</span> : null}
            </div>

            <div className="b3-home-stage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={stageScene.image}
                srcSet={artSrcSet(stageScene.image)}
                sizes="(min-width: 1200px) 1280px, 94vw"
                alt={"Illustration: " + stageScene.title}
                className="b3-home-stage-img"
              />
            </div>

            <p className="b3-home-scene-caption"><strong>{stageScene.title}</strong><span className="b3-home-scene-caption-ref">{stageScene.passage}</span></p>

            <div className="b3-home-cta-row b3-home-story-actions">
              <Link
                href={homeStoryTarget(stageScene.id)?.href ?? "/scene/" + stageScene.id + "?from=home"}
                className="b3-btn-primary"
                data-testid={"home-strip-" + stageScene.id}
              >
                Read &amp; Listen
              </Link>
              <Link href={homeStoryTarget(stageScene.id)?.href ?? "/scene/" + stageScene.id + "?from=home"} className="b3-btn-secondary">
                All 7 scenes →
              </Link>
            </div>

            <div className="b3-home-scene-picker" role="tablist" aria-label="Choose a painted story">
              {scenes.map((scene, idx) => {
                const isSelected = scene.id === stageScene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={"b3-home-scene-chip" + (isSelected ? " is-active" : "")}
                    onClick={() => setActiveSceneIdx(idx)}
                    data-testid={"home-story-pick-" + scene.id}
                  >
                    <img src={scene.image} alt="" className="b3-home-scene-thumb" />
                    <span className="b3-home-scene-chip-label">{scene.title}</span>
                    {mj.doneIds.includes(scene.id) ? (
                      <span className="home-paint-strip-done" aria-label="Finished">✓</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      <HomeTallShelf view={wideView} />

      {/* Row 2: Live Book & Chapter Picker + Interactive "What's on your mind?" */}
      <section className="b3-home-row-mid" aria-label="Bible launcher and guided help">
        <div className="b3-home-center-stack">
        {/* Left: Live Book & Chapter Picker */}
        <div className="b3-home-card b3-home-picker" data-testid="home-book-picker">
          <div className="b3-home-card-head b3-home-picker-head">
            <div>
              <span className="b3-home-eyebrow">All 66 Books</span>
              <h2 className="b3-home-heading">Jump into any chapter</h2>
            </div>
            <BookSwitcherTrigger bookName={null} className="b3-btn-ghost" testId="home-link-choose-book">
              All 66 list
            </BookSwitcherTrigger>
          </div>

          <div className="b3-picker-controls">
            <div className="b3-picker-tabs" role="tablist" aria-label="Testament">
              <button
                type="button"
                role="tab"
                aria-selected={testament === "ot" && !query.trim() && !(tallWide && !testamentPicked)}
                aria-pressed={testament === "ot" && !query.trim() && !(tallWide && !testamentPicked)}
                className={"b3-picker-tab" + (testament === "ot" && !query.trim() && !(tallWide && !testamentPicked) ? " is-active" : "")}
                onClick={() => {
                  setTestament("ot");
                  setTestamentPicked(true);
                  setQuery("");
                }}
              >
                Old Testament (39)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={testament === "nt" && !query.trim() && !(tallWide && !testamentPicked)}
                aria-pressed={testament === "nt" && !query.trim() && !(tallWide && !testamentPicked)}
                className={"b3-picker-tab" + (testament === "nt" && !query.trim() && !(tallWide && !testamentPicked) ? " is-active" : "")}
                onClick={() => {
                  setTestament("nt");
                  setTestamentPicked(true);
                  setQuery("");
                }}
              >
                New Testament (27)
              </button>
            </div>
            <input
              type="search"
              className="b3-picker-search"
              placeholder="Filter books (e.g. Romans, Psalms, Song of Solomon)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Filter 66 Bible books"
              data-testid="home-book-filter"
            />
          </div>

          <div className="b3-picker-split">
            <div className="b3-picker-book-list" role="listbox" aria-label="Bible books" ref={bookListRef}>
              {filteredBooks.map((b) => {
                const isSelected = b.slug === selectedBook.slug;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={"b3-picker-book-pill" + (isSelected ? " is-active" : "")}
                    onClick={() => setSelectedSlug(b.slug)}
                  >
                    {b.name}
                  </button>
                );
              })}
              {filteredBooks.length === 0 ? (
                <p className="b3-pane-muted">No matching books found.</p>
              ) : null}
            </div>

            <div className="b3-picker-preview" data-testid="home-book-preview">
              <div className="b3-picker-preview-head">
                <div>
                  <span className="b3-home-eyebrow">{selectedBook.section}</span>
                  <h3 className="b3-picker-preview-title">{selectedBook.name}</h3>
                </div>
                <Link href={"/book/" + selectedBook.slug} className="b3-inline-action">
                  Overview →
                </Link>
              </div>
              <p className="b3-picker-preview-desc">{selectedBook.synopsis}</p>
              <div className="b3-picker-ch-grid" aria-label={selectedBook.name + " chapters"} ref={chapterGridRef}>
                {previewChapters.map((c) => (
                  <Link
                    key={c}
                    href={"/book/" + selectedBook.slug + "/" + c + "?from=home"}
                    className="b3-picker-ch-pill"
                  >
                    {c}
                  </Link>
                ))}
                <Link href={"/book/" + selectedBook.slug} className="b3-picker-ch-more" hidden>
                  +more
                </Link>
              </div>
            </div>
          </div>
        </div>

        </div>
      </section>
    </div>
  );
}
