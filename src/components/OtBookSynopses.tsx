"use client";


import { useEffect, useRef, useState } from "react";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { otBookAudioPath, otBooksBySection, OT_BOOKS, OT_BOOK_COUNT, type OtBookSynopsis } from "@/lib/otBooks";
import { HomeBookNameLink } from "@/components/HomeBookNameLink";
import { useAppSettings } from "./useAppSettings";
import { useListeningTracker } from "./useListeningTracker";

function ListenButton({
  label,
  pressed,
  onClick,
  testId,
  sourceId,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
  testId: string;
  sourceId: string;
}) {
  return (
    <button
      type="button"
      className="journey-listen-btn ot-book-listen-btn"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      data-testid={testId}
      data-listen-source={sourceId}
    >
      {pressed ? "⏸ Pause" : "🔊 Listen"}
    </button>
  );
}


export function OtBookSynopses() {
  const settings = useAppSettings();
  const audioRef = useRef<HTMLAudioElement>(null);
  const queueRef = useRef<OtBookSynopsis[]>([]);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  // Wide screens (Barry, Dec 22, 2026): the list is not on screen all the time; the button opens it as a pop-up.
  // Escape closes that pop-up.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { audioRef.current?.pause(); setOpen(false); };
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open || typeof window === "undefined" || !window.matchMedia) return;
    if (!window.matchMedia("(min-width: 1200px)").matches) return;
    const panel = document.getElementById("ot-books-panel");
    if (!panel) return;
    panel.querySelectorAll<HTMLDetailsElement>("details.ot-books-group").forEach((el) => {
      el.open = true;
    });
  }, [open]);
  const listen = useListeningTracker("ot-books");

  useEffect(() => {
    return () => {
      const el = audioRef.current;
      if (!el) return;
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, []);

  useEffect(() => onOtherAudioStart("journey", () => audioRef.current?.pause()), []);

  const playBook = (book: OtBookSynopsis, queue: OtBookSynopsis[]) => {
    const el = audioRef.current;
    if (!el) return;
    setError(null);
    queueRef.current = queue;
    el.src = otBookAudioPath(book.slug);
    setActiveSlug(book.slug);
    announceAudioStart("journey");
    const attempt = el.play();
    if (attempt) {
      attempt.catch(() => {
        setError(`Could not play the ${book.name} synopsis.`);
        setActiveSlug(null);
        setPlayingAll(false);
      });
    }
  };

  const toggleBook = (book: OtBookSynopsis) => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused && el.getAttribute("src") && activeSlug === book.slug) {
      el.pause();
      return;
    }
    setPlayingAll(false);
    playBook(book, []);
  };

  const toggleAll = () => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused && el.getAttribute("src") && playingAll) {
      el.pause();
      return;
    }
    const first = OT_BOOKS[0];
    if (!first) return;
    setPlayingAll(true);
    playBook(first, OT_BOOKS.slice(1));
  };

  const toggleOpen = () => {
    setOpen((current) => {
      const next = !current;
      if (!next) {
        audioRef.current?.pause();
      }
      return next;
    });
  };

  const onEnded = () => {
    listen.onEnded();
    const next = queueRef.current[0];
    if (next) {
      queueRef.current = queueRef.current.slice(1);
      playBook(next, queueRef.current);
      setPlayingAll(true);
      return;
    }
    setActiveSlug(null);
    setPlayingAll(false);
  };

  const groups = otBooksBySection();
  const showListen = settings.narration;

  return (
    <section
      className={open ? "ot-books is-open" : "ot-books"}
      aria-labelledby="ot-books-heading"
      data-testid="ot-books"
    >
      <button
        type="button"
        id="ot-books-heading"
        className="ot-books-toggle"
        aria-expanded={open}
        aria-controls="ot-books-panel"
        onClick={toggleOpen}
        data-testid="ot-books-toggle"
      >
        <span className="ot-books-toggle-label">
          Old Testament at a glance: {OT_BOOK_COUNT} books
        </span>
        <span className="ot-books-chevron" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open ? (
        <button type="button" className="books-popup-backdrop" aria-label="Close the Old Testament list" tabIndex={-1} onClick={() => { audioRef.current?.pause(); setOpen(false); }} />
      ) : null}
      {open ? (
        <div id="ot-books-panel" className="ot-books-panel" role="dialog" aria-label="Old Testament books" data-testid="ot-books-panel">
          <button type="button" className="books-popup-close" data-testid="ot-books-popup-close" onClick={() => { audioRef.current?.pause(); setOpen(false); }}>
            Close
          </button>
          <div className="ot-books-head">
            <p className="ot-books-lead">
              A short synopsis of each book, from Genesis to Malachi, in our own words (not Scripture
              text).
            </p>
            {showListen ? (
              <div className="ot-books-all">
                <ListenButton
                  label={playingAll && activeSlug ? "Pause the Old Testament synopses" : "Listen to all Old Testament synopses"}
                  pressed={Boolean(playingAll && activeSlug)}
                  onClick={toggleAll}
                  testId="ot-listen-all"
                  sourceId="ot-books-all"
                />
              </div>
            ) : null}
          </div>
          {error ? <div className="banner error">{error}</div> : null}
          <audio
            ref={audioRef}
            preload="none"
            onPlay={listen.onPlay}
            onPause={listen.onPause}
            onEnded={onEnded}
            onTimeUpdate={listen.onTimeUpdate}
          />
          <div className="ot-books-groups">
            {groups.map((group) => (
              <details key={group.section} className="ot-books-group">
                <summary className="ot-books-summary">
                  <span className="ot-books-section-name">{group.section}</span>
                  <span className="ot-books-cue">
                    <span className="ot-books-count">{group.books.length} books</span>
                    <span className="ot-books-cue-action" aria-hidden="true">
                      <span className="ot-books-cue-show">Show</span>
                      <span className="ot-books-cue-hide">Hide</span>
                      <span className="ot-books-cue-chevron" />
                    </span>
                  </span>
                </summary>
                <ul className="ot-books-scroller">
                  {group.books.map((book) => {
                    const listening = activeSlug === book.slug;
                    return (
                      <li
                        key={book.slug}
                        className={listening ? "ot-book is-listening" : "ot-book"}
                        data-testid={`ot-book-${book.slug}`}
                        data-listening={listening ? "true" : "false"}
                      >
                        <div className="ot-book-top">
                          <h3 className="ot-book-name">
                            <HomeBookNameLink slug={book.slug} name={book.name} testId={`ot-book-focus-${book.slug}`} />
                          </h3>
                          {showListen ? (
                            <ListenButton
                              label={listening ? `Pause ${book.name}` : `Listen to ${book.name}`}
                              pressed={listening}
                              onClick={() => toggleBook(book)}
                              testId={`ot-book-listen-${book.slug}`}
                              sourceId={`ot-book-${book.slug}`}
                            />
                          ) : null}
                        </div>
                        <p className={listening ? "ot-book-synopsis speech-verse-active" : "ot-book-synopsis"}>
                          {book.synopsis}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
