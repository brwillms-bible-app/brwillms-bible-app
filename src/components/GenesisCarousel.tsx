"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { LAST_SCENE_EVENT, readLastScene } from "@/lib/continueProgress";
import { genesisCarouselSlides, initialCarouselIndex, type CarouselSlide } from "@/lib/genesisCarousel";

const SWIPE_PX = 40;

/**
 * One centered Genesis card at a time, with prev/next, dots, swipe, and arrow keys.
 * Starts on the last-read v1 scene, or Day One. Does not wrap at the ends.
 */
export function GenesisCarousel({ slides, label = "Genesis scenes" }: { slides?: CarouselSlide[]; label?: string }) {
  // Memoize the default slide list. genesisCarouselSlides() returns a new array
  // each call, and a last-scene sync effect that depends on that array would
  // re-run after every Next/Previous click and snap the index back.
  const items = useMemo(() => slides ?? genesisCarouselSlides(), [slides]);
  const [index, setIndex] = useState(0);
  const startX = useRef<number | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => {
    const sync = () => setIndex(initialCarouselIndex(readLastScene()?.sceneId ?? null, itemsRef.current));
    sync();
    window.addEventListener(LAST_SCENE_EVENT, sync);
    return () => window.removeEventListener(LAST_SCENE_EVENT, sync);
  }, []);

  if (items.length === 0) return null;

  const safeIndex = Math.min(index, items.length - 1);
  const slide = items[safeIndex];
  const atStart = safeIndex <= 0;
  const atEnd = safeIndex >= items.length - 1;
  const go = (next: number) => setIndex(Math.max(0, Math.min(items.length - 1, next)));

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(safeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      go(safeIndex + 1);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    startX.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const start = startX.current;
    startX.current = null;
    if (start == null) return;
    const delta = event.clientX - start;
    if (delta > SWIPE_PX) go(safeIndex - 1);
    else if (delta < -SWIPE_PX) go(safeIndex + 1);
  };

  const live = `${slide.title}, ${safeIndex + 1} of ${items.length}`;

  return (
    <section
      className="genesis-carousel"
      aria-roledescription="carousel"
      aria-label={label}
      data-testid="genesis-carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        startX.current = null;
      }}
    >
      <div className="genesis-carousel-row">
        <button
          type="button"
          className="genesis-carousel-btn"
          aria-label="Previous"
          disabled={atStart}
          onClick={() => go(safeIndex - 1)}
          data-testid="carousel-prev"
        >
          ‹
        </button>
        <Link href={slide.href} className="genesis-carousel-card" data-testid="carousel-card">
          {slide.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={slide.image} alt={slide.title} className="genesis-carousel-thumb" />
          ) : null}
          <span className="genesis-carousel-copy">
            <strong>{slide.title}</strong>
            {slide.passage ? <span className="genesis-carousel-passage">{slide.passage}</span> : null}
          </span>
        </Link>
        <button
          type="button"
          className="genesis-carousel-btn"
          aria-label="Next"
          disabled={atEnd}
          onClick={() => go(safeIndex + 1)}
          data-testid="carousel-next"
        >
          ›
        </button>
      </div>
      <div className="genesis-carousel-footer">
        <div className="genesis-carousel-dots" aria-hidden="true">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`genesis-carousel-dot${i === safeIndex ? " is-active" : ""}`}
              tabIndex={-1}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <p className="genesis-carousel-count" aria-hidden="true">
          {safeIndex + 1} of {items.length}
        </p>
      </div>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </section>
  );
}
