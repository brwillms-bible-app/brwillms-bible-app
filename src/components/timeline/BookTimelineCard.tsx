"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { BookTimeline, TimelineEvent, TimelineSection } from "@/lib/bookTimeline";

function eventPeek(e: TimelineEvent): string {
  return e.reference ? `${e.title} \u00b7 ${e.reference}` : e.title;
}

function countLabel(n: number): string {
  return `${n} event${n === 1 ? "" : "s"}`;
}

/**
 * The compact timeline card every book gets: a summary line, then one swipe row of dots.
 * Events mode: a dot per event (tap opens its scene). Sections mode: a dot per main section; tapping swaps
 * that section's events into the same row, so the card never changes height. "List" opens a compact text list.
 */
export function BookTimelineCard({ timeline }: { timeline: BookTimeline }) {
  const { name, phrase, mode, events, eventCount, sections } = timeline;
  const [openId, setOpenId] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [more, setMore] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const section: TimelineSection | undefined = sections?.find((s) => s.id === openId);
  const dots: TimelineEvent[] = section ? section.events : mode === "sections" ? [] : events;

  const measure = () => {
    const el = trackRef.current;
    if (!el) return;
    // Size stops so a whole number of them fills the visible track exactly (no label cut at the card edge).
    el.style.removeProperty("--btl-dot");
    const stops = el.querySelectorAll<HTMLElement>(":scope > .btl-dot");
    const width = el.clientWidth;
    if (stops.length > 0 && width > 0) {
      let natural = 0;
      for (const s of stops) natural = Math.max(natural, parseFloat(getComputedStyle(s).minWidth) || 72);
      if (!natural) natural = 72;
      if (stops.length * natural > width + 0.5) {
        const fit = Math.max(1, Math.floor(width / natural + 1e-6));
        el.style.setProperty("--btl-dot", width / fit + "px");
      }
    }
    setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
  };

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollLeft = 0;
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [openId, mode]);

  const sub = peek ?? (section ? `${section.label} \u00b7 ${section.reference}` : phrase);
  const peekProps = (text: string) => ({
    onMouseEnter: () => setPeek(text),
    onMouseLeave: () => setPeek(null),
    onFocus: () => setPeek(text),
    onBlur: () => setPeek(null),
  });

  return (
    <div className="btl" data-testid="book-timeline-card" data-mode={mode} data-expanded={section ? "true" : "false"}>
      <div className="btl-card">
        <div className="btl-head">
          <div className="btl-head-text">
            <p className={`btl-sub${peek ? " is-peek" : ""}`} data-testid="book-timeline-card-sub">{sub}</p>
          </div>
          {more ? (
            <span className="btl-swipe-cue" aria-hidden="true" data-testid="book-timeline-swipe-cue">
              Swipe →
            </span>
          ) : null}
          {eventCount > 0 ? (
            <button
              type="button"
              className="btl-list-btn"
              aria-expanded={listOpen}
              aria-controls={listId}
              onClick={() => setListOpen((v) => !v)}
              data-testid="book-timeline-list-toggle"
            >
              <span>List</span>
            </button>
          ) : null}
        </div>
        <div className={`btl-track-wrap${more ? " has-more" : ""}`}>
          <div
            className="btl-track"
            ref={trackRef}
            onScroll={measure}
            role="group"
            aria-label={section ? `${section.label}: ${countLabel(section.events.length)}` : `The Book of ${name}`}
            data-testid="book-timeline-track"
          >
            {section ? (
              <button
                type="button"
                className="btl-dot btl-back"
                onClick={() => {
                  setOpenId(null);
                  setPeek(null);
                }}
                data-testid="book-timeline-sections-back"
              >
                <span className="btl-pip is-back" aria-hidden="true">{"\u2039"}</span>
                <span className="btl-lab">All sections</span>
              </button>
            ) : null}
            {mode === "sections" && !section
              ? sections!.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="btl-dot is-section"
                    aria-expanded={false}
                    aria-label={`${s.label}, ${countLabel(s.events.length)}, ${s.reference}. Show events`}
                    onClick={() => {
                      setOpenId(s.id);
                      setPeek(null);
                    }}
                    data-testid={`book-timeline-section-${s.id}`}
                    {...peekProps(`${countLabel(s.events.length)} \u00b7 ${s.reference}`)}
                  >
                    <span className="btl-pip" aria-hidden="true" />
                    <span className="btl-lab">{s.label}</span>
                  </button>
                ))
              : dots.map((e) =>
                  e.sceneId ? (
                    <Link
                      key={e.id}
                      href={`/scene/${e.sceneId}`}
                      className="btl-dot"
                      aria-label={eventPeek(e)}
                      title={eventPeek(e)}
                      data-testid={`book-timeline-dot-${e.id}`}
                      {...peekProps(eventPeek(e))}
                    >
                      <span className="btl-pip" aria-hidden="true" />
                      <span className="btl-lab">{e.label}</span>
                    </Link>
                  ) : (
                    <button
                      key={e.id}
                      type="button"
                      className="btl-dot"
                      aria-label={eventPeek(e)}
                      title={eventPeek(e)}
                      onClick={() => setPeek(eventPeek(e))}
                      data-testid={`book-timeline-dot-${e.id}`}
                      {...peekProps(eventPeek(e))}
                    >
                      <span className="btl-pip" aria-hidden="true" />
                      <span className="btl-lab">{e.label}</span>
                    </button>
                  ),
                )}
          </div>
        </div>
      </div>
      {listOpen ? (
        <div id={listId} className="btl-list" data-testid="book-timeline-list">
          {mode === "sections" ? (
            sections!.map((s) => (
              <section key={s.id} aria-label={s.label}>
                <h3 className="btl-list-h">
                  {s.label} <span className="muted">{s.reference}</span>
                </h3>
                <EventList events={s.events} />
              </section>
            ))
          ) : (
            <EventList events={events} />
          )}
        </div>
      ) : null}
    </div>
  );
}

function EventList({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="btl-list-ol">
      {events.map((e) => (
        <li key={e.id}>
          {e.sceneId ? (
            <Link href={`/scene/${e.sceneId}`} className="btl-list-row">
              <strong>{e.title}</strong>
              <span className="muted">{e.reference}</span>
            </Link>
          ) : (
            <span className="btl-list-row">
              <strong>{e.title}</strong>
              <span className="muted">{e.reference}</span>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
