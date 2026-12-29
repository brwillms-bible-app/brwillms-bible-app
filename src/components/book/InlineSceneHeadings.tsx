"use client";

import { ExpandMark } from "@/components/ExpandMark";
import Link, { useLinkStatus } from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { artSrcSet } from "@/lib/artSrcSet";
import { trapTabKey } from "@/lib/unlockReveal";
import type { InlineSceneHeading, InlineSceneStyle } from "@/lib/inlineSceneHeadings";
import { STUDY_SCENE_SELECT_EVENT, useChapterStudyOptional } from "@/components/ChapterStudyContext";

/**
 * Inline scene subheadings prototype (all 8 built books), three trio directions selectable with ?style=:
 *  - editorial: study-Bible heading with a low, wide art strip and a quiet text link.
 *  - minimal: hairline divider, serif title + muted range, small art peek; tap opens a bottom
 *    sheet (phones) or side sheet (desktop) with painting, summary, characters and scene link.
 *  - expand (default, Barry's pick, Dec 19, 2026): one quiet heading line with a chevron; tap expands
 *    the painting and notes inline. Tapping the opened painting or notes collapses it again.
 * Headings are list items directly above each scene's starting verse, so verse anchors (#vN),
 * continuous audio and scroll-follow keep working. Nothing is boxed; the active scene gets a
 * quiet warm tint on the title only.
 */

interface InlineSceneState {
  headings: readonly InlineSceneHeading[];
  bookName: string;
  chapter: number;
  style: InlineSceneStyle;
}

const InlineSceneContext = createContext<InlineSceneState | null>(null);

export function InlineSceneHeadingsProvider({
  headings,
  bookName,
  chapter,
  style = "expand",
  children,
}: Omit<InlineSceneState, "style"> & { style?: InlineSceneStyle; children: ReactNode }) {
  const value = useMemo(() => ({ headings, bookName, chapter, style }), [headings, bookName, chapter, style]);
  return <InlineSceneContext.Provider value={value}>{children}</InlineSceneContext.Provider>;
}

/**
 * Lookup for headings inside a verse list (called once per list, never inside a loop hook).
 * Outside an enabled book chapter there is no provider, so it always returns null and nothing changes.
 */
export function useInlineSceneHeadings(): {
  state: InlineSceneState | null;
  before: (verse: number) => InlineSceneHeading | undefined;
} {
  const state = useContext(InlineSceneContext);
  return {
    state,
    before: (verse: number) => state?.headings.find((h) => h.beforeVerse === verse),
  };
}

/**
 * Label of the expanded panel's "Open notes, map & quiz" link. While the scene route is loading
 * (Next 15 useLinkStatus, read inside the Link), it says "Opening…" so a tap never feels ignored.
 */
function SceneMoreLabel() {
  const { pending } = useLinkStatus();
  return (
    <span className="jis-exp-more-label" data-pending={pending ? "true" : "false"} aria-live="polite">
      {pending ? "Opening…" : <>Open notes, map &amp; quiz &rarr;</>}
    </span>
  );
}

function visibleBox(el: HTMLElement): { top: number; bottom: number } {
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.body) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    }
    node = node.parentElement;
  }
  const vv = window.visualViewport;
  return { top: vv?.offsetTop ?? 0, bottom: (vv?.offsetTop ?? 0) + (vv?.height ?? window.innerHeight) };
}

/**
 * The verse the reader is on: the audio read-along verse while one is highlighted, otherwise the
 * verse nearest the top of the visible reading area (reading position).
 */
function useCurrentVerse(anchor: React.RefObject<HTMLElement | null>, enabled: boolean): number {
  const [verse, setVerse] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const compute = () => {
      frame = 0;
      const list = anchor.current?.closest("ol");
      if (!list) return;
      const active = list.querySelector<HTMLElement>("li.speech-verse-active[data-verse]");
      if (active) {
        setVerse(Number(active.dataset.verse) || 0);
        return;
      }
      const box = visibleBox(list);
      const line = box.top + Math.min(140, (box.bottom - box.top) * 0.25);
      let chosen = 0;
      for (const li of Array.from(list.querySelectorAll<HTMLElement>("li[data-verse]"))) {
        const rect = li.getBoundingClientRect();
        if (rect.bottom <= box.top + 1) continue;
        if (rect.top <= line || chosen === 0) chosen = Number(li.dataset.verse) || chosen;
        if (rect.top > line) break;
      }
      setVerse(chosen);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(compute);
    };
    schedule();
    const list = anchor.current?.closest("ol");
    const observer = list ? new MutationObserver(schedule) : null;
    observer?.observe(list as Node, { attributes: true, subtree: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", schedule, { passive: true });
    document.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      document.removeEventListener("scroll", schedule, { capture: true } as EventListenerOptions);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [anchor, enabled]);
  return verse;
}

/** Shared dialog behaviour: Escape closes, Tab stays inside, focus returns without scrolling. */
function useDialog(rootRef: React.RefObject<HTMLElement | null>, closeRef: React.RefObject<HTMLElement | null>, onClose: () => void, mounted: boolean) {
  useEffect(() => {
    if (!mounted) return;
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      trapTabKey(e, rootRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus({ preventScroll: true });
    };
  }, [mounted, onClose, rootRef, closeRef]);
}

function PaintingViewer({ heading, onClose }: { heading: InlineSceneHeading; onClose: () => void }) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useDialog(rootRef, closeRef, onClose, mounted);
  if (!mounted) return null;
  const src = heading.thumbnail;
  return createPortal(
    <div
      className="inline-scene-viewer image-lightbox"
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid="inline-scene-viewer"
      data-scene-id={heading.id}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <figure className="inline-scene-viewer-figure">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} srcSet={artSrcSet(src)} sizes="100vw" alt={"Painting: " + heading.title} />
        <figcaption id={titleId} className="inline-scene-viewer-caption">
          <span className="inline-scene-viewer-title">{heading.title}</span>
          <span className="inline-scene-viewer-range">{heading.rangeLabel}</span>
        </figcaption>
      </figure>
      <button type="button" className="image-lightbox-close" ref={closeRef} onClick={onClose} aria-label="Close painting">
        &times;
      </button>
    </div>,
    document.body,
  );
}

function SceneNotes({ heading }: { heading: InlineSceneHeading }) {
  return (
    <div className="jis-notes">
      {heading.summary ? <p className="jis-summary">{heading.summary}</p> : null}
      {heading.whyItMatters ? (
        <p className="jis-why">
          <span className="jis-kicker">Why it matters</span> {heading.whyItMatters}
        </p>
      ) : null}
      {heading.who && heading.who.length > 0 ? (
        <p className="jis-who">
          <span className="jis-kicker">In this scene</span> {heading.who.join(", ")}
        </p>
      ) : null}
      {heading.where && heading.where.length > 0 ? (
        <p className="jis-where">
          <span className="jis-kicker">Where</span> {heading.where.join(", ")}
        </p>
      ) : null}
    </div>
  );
}

/** Minimal direction: bottom sheet on phones, side sheet on desktop and ultra-wide. */
function SceneSheet({ heading, state, onClose }: { heading: InlineSceneHeading; state: InlineSceneState; onClose: () => void }) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useDialog(rootRef, closeRef, onClose, mounted);
  // Remember every scroll position and put it back on close, so the reader lands exactly where they were.
  useEffect(() => {
    if (!mounted) return;
    const scrollers = Array.from(document.querySelectorAll<HTMLElement>(".reader-scroll, .reader-dash-scroll"));
    const saved = scrollers.map((el) => el.scrollTop);
    const winY = window.scrollY;
    const winX = window.scrollX;
    return () => {
      scrollers.forEach((el, i) => {
        el.scrollTop = saved[i];
      });
      window.scrollTo(winX, winY);
    };
  }, [mounted]);
  if (!mounted) return null;
  const src = heading.thumbnail;
  const continued = heading.continuedFrom !== undefined;
  return createPortal(
    <div
      className="jis-sheet-backdrop"
      data-testid="inline-scene-sheet-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="jis-sheet"
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="inline-scene-sheet"
        data-scene-id={heading.id}
      >
        <div className="jis-sheet-handle" aria-hidden="true" />
        <button type="button" className="jis-sheet-close" ref={closeRef} onClick={onClose} aria-label="Close scene details">
          &times;
        </button>
        <div className="jis-sheet-body">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="jis-sheet-art" src={src} srcSet={artSrcSet(src)} sizes="(min-width: 701px) 480px, 100vw" alt={"Painting: " + heading.title} />
          {continued ? (
            <p className="jis-continued">
              Continued from {state.bookName} {heading.continuedFrom}
            </p>
          ) : null}
          <h2 id={titleId} className="jis-sheet-title">
            {heading.title}
          </h2>
          <p className="jis-sheet-range">{heading.rangeLabel}</p>
          <SceneNotes heading={heading} />
          <Link href={"/scene/" + heading.id} className="jis-sheet-link" data-testid="inline-scene-sheet-link">
            Open the full scene: notes, map &amp; quiz &rarr;
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function ContinuedKicker({ heading, state }: { heading: InlineSceneHeading; state: InlineSceneState }) {
  if (heading.continuedFrom === undefined) return null;
  return (
    <span className="jis-continued">
      Continued from {state.bookName} {heading.continuedFrom}
    </span>
  );
}

function Thumb({ heading, className, w, h }: { heading: InlineSceneHeading; className: string; w: number; h: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={heading.thumbnail.replace(/\.webp$/, "-phone.webp")}
      alt=""
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
    />
  );
}

export function InlineSceneHeadingItem({ heading, state }: { heading: InlineSceneHeading; state: InlineSceneState }) {
  const ref = useRef<HTMLLIElement>(null);
  const current = useCurrentVerse(ref, true);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const expRowRef = useRef<HTMLButtonElement>(null);
  const revealRow = useRef(false);
  /** Collapse the expand panel; afterwards bring the heading row back if it scrolled off the top. */
  const collapseExpanded = useCallback(() => {
    revealRow.current = true;
    setExpanded(false);
  }, []);
  useLayoutEffect(() => {
    if (expanded || !revealRow.current) return;
    revealRow.current = false;
    const row = expRowRef.current;
    if (!row) return;
    const box = visibleBox(row);
    // Only when the heading row has scrolled above the visible reading area.
    if (row.getBoundingClientRect().top < box.top) {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      row.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    }
  }, [expanded]);
  /** One-tap collapse: anywhere on the opened panel closes it, except links (and other controls). */
  const onPanelClick = useCallback(
    (e: ReactMouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("a")) return;
      const control = target?.closest("button");
      if (control && !control.classList.contains("jis-exp-art-btn")) return;
      // Selecting notes text is not a tap to close.
      const selection = window.getSelection?.();
      if (selection && !selection.isCollapsed && selection.toString().trim()) return;
      collapseExpanded();
    },
    [collapseExpanded],
  );
  const readingActive = current >= heading.from && current <= heading.to;
  const study = useChapterStudyOptional();
  const shownInPanel = Boolean(study && study.activeSceneId === heading.id);
  // Wide (>= 1200px): the heading of the scene shown in the right panel carries the minus circle.
  const wideShown = shownInPanel;
  const active = readingActive;
  const continued = heading.continuedFrom !== undefined;
  const style = state.style;
  const label = continued
    ? "Continued from " + state.bookName + " " + heading.continuedFrom + ": " + heading.title + ", " + heading.rangeLabel
    : heading.title + ", " + heading.rangeLabel;
  const panelId = "jis-expand-" + heading.id + "-" + heading.beforeVerse;
  return (
    <li
      ref={ref}
      className={
        "inline-scene-heading jis jis-" + style +
        (continued ? " is-continued" : "") +
        (active ? " is-active-scene" : "") +
        (heading.beforeVerse === 1 ? " is-first" : "") +
        (expanded ? " is-expanded" : "") +
        (wideShown ? " is-shown-in-panel" : "")
      }
      data-testid="inline-scene-heading"
      data-style={style}
      data-scene-id={heading.id}
      data-before-verse={heading.beforeVerse}
      data-active={active ? "true" : "false"}
      data-continued={continued ? "true" : undefined}
      data-expanded={style === "expand" ? (expanded ? "true" : "false") : undefined}
    >
      {style === "editorial" ? (
        <div className="jis-ed">
          <ContinuedKicker heading={heading} state={state} />
          <span className="jis-ed-range">{heading.rangeLabel}</span>
          <span className="jis-ed-title" role="heading" aria-level={2}>
            {heading.title}
          </span>
          <button
            type="button"
            className="jis-ed-art"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={"View the painting: " + label}
            data-testid="inline-scene-open"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heading.thumbnail}
              srcSet={artSrcSet(heading.thumbnail)}
              sizes="(min-width: 701px) 672px, 100vw"
              alt=""
              width={1280}
              height={427}
              loading="lazy"
              decoding="async"
            />
          </button>
          <Link
            href={"/scene/" + heading.id}
            className="jis-ed-more"
            data-testid="inline-scene-more"
            aria-label={"Notes, map and more about this scene: " + heading.title}
          >
            Notes, map &amp; more &rarr;
          </Link>
          {open ? <PaintingViewer heading={heading} onClose={close} /> : null}
        </div>
      ) : null}

      {style === "minimal" ? (
        <>
          <button
            type="button"
            className="jis-min"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-label={"About this scene: " + label}
            data-testid="inline-scene-open"
          >
            <span className="jis-min-text">
              <ContinuedKicker heading={heading} state={state} />
              <span className="jis-min-title">{heading.title}</span>
              <span className="jis-min-range">{heading.rangeLabel}</span>
            </span>
            <Thumb heading={heading} className="jis-min-peek" w={72} h={44} />
          </button>
          {open ? <SceneSheet heading={heading} state={state} onClose={close} /> : null}
        </>
      ) : null}

      {style === "expand" ? (
        <>
          <button
            type="button"
            ref={expRowRef}
            className="jis-exp"
            onClick={() => {
              // Wide / ultra-wide (>= 1200px, Barry approved Dec 28, 2026): keep Scripture and audio as they are and
              // show this scene in the right study panel (Art) instead of opening a second painting in the text.
              // Phone (< 1200px) keeps the boxed inline expand.
              if (window.matchMedia("(min-width: 1200px)").matches && document.querySelector(".b3-study-right")) {
                window.dispatchEvent(new CustomEvent(STUDY_SCENE_SELECT_EVENT, { detail: { sceneId: heading.id } }));
                if (expanded) setExpanded(false);
                return;
              }
              if (expanded) collapseExpanded();
              else setExpanded(true);
            }}
            aria-expanded={expanded}
            aria-controls={panelId}
            aria-label={(expanded ? "Hide the painting and notes: " : "Show the painting and notes: ") + label}
            data-testid="inline-scene-open"
          >
            <Thumb heading={heading} className="jis-exp-thumb" w={56} h={40} />
            <span className="jis-exp-text">
              <ContinuedKicker heading={heading} state={state} />
              <span className="jis-exp-line">
                <span className="jis-exp-title">{heading.title}</span>
                <span className="jis-exp-range">{heading.rangeLabel}</span>
              </span>
            </span>
            {wideShown ? (
              <span className="jis-in-panel" aria-hidden="true">
                In panel
              </span>
            ) : null}
            <ExpandMark expanded={expanded} className="jis-mark-phone" />
            <span className={"expand-mark jis-mark-wide" + (wideShown ? " is-open" : "")} aria-hidden="true">
              <span className="expand-mark-plus">+</span>
              <span className="expand-mark-minus">−</span>
            </span>
          </button>
          {expanded ? (
            <div className="jis-exp-panel" id={panelId} data-testid="inline-scene-expanded" onClick={onPanelClick}>
              <button
                type="button"
                className="jis-exp-art-btn"
                onClick={collapseExpanded}
                aria-expanded={true}
                aria-controls={panelId}
                aria-label={"Hide painting and notes: " + heading.title}
                data-testid="inline-scene-collapse-art"
              >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="jis-exp-art"
                src={heading.thumbnail}
                srcSet={artSrcSet(heading.thumbnail)}
                sizes="(min-width: 701px) 672px, 100vw"
                alt={"Painting: " + heading.title}
                width={1280}
                height={720}
              />
              </button>
              <SceneNotes heading={heading} />
              <Link
                href={"/scene/" + heading.id}
                prefetch={true}
                className="jis-exp-more"
                data-testid="inline-scene-more"
                aria-label={"Open notes, map and quiz: " + heading.title}
              >
                <SceneMoreLabel />
              </Link>
            </div>
          ) : null}
        </>
      ) : null}
    </li>
  );
}
