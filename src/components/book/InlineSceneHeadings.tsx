"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { artSrcSet } from "@/lib/artSrcSet";
import { trapTabKey } from "@/lib/unlockReveal";
import type { InlineSceneHeading } from "@/lib/inlineSceneHeadings";

/**
 * John inline scene subheadings prototype. Compact, fixed-height scene headings rendered as
 * list items directly above each scene's starting verse inside the chapter's verse list, so the
 * verse anchors (#vN), continuous audio and scroll-follow keep working unchanged. Tapping the
 * thumbnail or title opens the full painting in a portaled overlay (the reading column never
 * changes height, so audio scroll-follow never jumps). "More about this scene" links to the
 * standalone /scene/<id> page, where notes, map, characters and quiz already live.
 */

interface InlineSceneState {
  headings: readonly InlineSceneHeading[];
  bookName: string;
  chapter: number;
}

const InlineSceneContext = createContext<InlineSceneState | null>(null);

export function InlineSceneHeadingsProvider({
  headings,
  bookName,
  chapter,
  children,
}: InlineSceneState & { children: ReactNode }) {
  const value = useMemo(() => ({ headings, bookName, chapter }), [headings, bookName, chapter]);
  return <InlineSceneContext.Provider value={value}>{children}</InlineSceneContext.Provider>;
}

/**
 * Lookup for headings inside a verse list (called once per list, never inside a loop hook).
 * Outside a John chapter there is no provider, so it always returns null and nothing changes.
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

function PaintingViewer({
  heading,
  onClose,
}: {
  heading: InlineSceneHeading;
  onClose: () => void;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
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
      // Return focus without scrolling, so the reading position and audio follow stay put.
      prev?.focus({ preventScroll: true });
    };
  }, [mounted, onClose]);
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
        <img src={src} srcSet={artSrcSet(src)} sizes="100vw" alt={`Painting: ${heading.title}`} />
        <figcaption id={titleId} className="inline-scene-viewer-caption">
          <span className="inline-scene-viewer-title">{heading.title}</span>
          <span className="inline-scene-viewer-range">{heading.rangeLabel}</span>
          <Link href={`/scene/${heading.id}`} className="inline-scene-viewer-more" data-testid="inline-scene-viewer-more">
            More about this scene
          </Link>
        </figcaption>
      </figure>
      <button type="button" className="image-lightbox-close" ref={closeRef} onClick={onClose} aria-label="Close painting">
        &times;
      </button>
    </div>,
    document.body,
  );
}

export function InlineSceneHeadingItem({ heading, state }: { heading: InlineSceneHeading; state: InlineSceneState }) {
  const ref = useRef<HTMLLIElement>(null);
  const current = useCurrentVerse(ref, true);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const active = current >= heading.from && current <= heading.to;
  const continued = heading.continuedFrom !== undefined;
  const label = continued
    ? `Continued from ${state.bookName} ${heading.continuedFrom}: ${heading.title}, ${heading.rangeLabel}`
    : `${heading.title}, ${heading.rangeLabel}`;
  return (
    <li
      ref={ref}
      className={`inline-scene-heading${continued ? " is-continued" : ""}${active ? " is-active-scene" : ""}`}
      data-testid="inline-scene-heading"
      data-scene-id={heading.id}
      data-before-verse={heading.beforeVerse}
      data-active={active ? "true" : "false"}
      data-continued={continued ? "true" : undefined}
    >
      <button
        type="button"
        className="inline-scene-open"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`View the painting: ${label}`}
        data-testid="inline-scene-open"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="inline-scene-thumb"
          src={heading.thumbnail.replace(/\.webp$/, "-phone.webp")}
          alt=""
          width={64}
          height={48}
          loading="lazy"
          decoding="async"
        />
        <span className="inline-scene-text">
          {continued ? (
            <span className="inline-scene-continued">
              Continued from {state.bookName} {heading.continuedFrom}
            </span>
          ) : null}
          <span className="inline-scene-title">{heading.title}</span>
          <span className="inline-scene-range">{heading.rangeLabel}</span>
        </span>
      </button>
      <Link
        href={`/scene/${heading.id}`}
        className="inline-scene-more"
        data-testid="inline-scene-more"
        aria-label={`More about this scene: ${heading.title}`}
      >
        <span className="inline-scene-more-label">More about this scene</span>
      </Link>
      {open ? <PaintingViewer heading={heading} onClose={close} /> : null}
    </li>
  );
}
