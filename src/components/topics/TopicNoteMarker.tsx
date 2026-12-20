"use client";

import { useId, useState } from "react";

/**
 * Gentle superscript study-note marker for Nave's 1896 index.
 * Tap to peek the note in place (so readers never lose their place on long topics),
 * with a jump link to the numbered note in "Notes on Nave's 1896 index" at the bottom.
 */
export function TopicNoteMarker({ n, text, noteId }: { n: number; text: string; noteId: string }) {
  const [open, setOpen] = useState(false);
  const peekId = useId();
  return (
    <span className="topic-note-wrap">
      <button
        type="button"
        className="topic-note-marker"
        aria-expanded={open}
        aria-controls={peekId}
        aria-label={"Study note " + n}
        data-testid={"topic-note-marker-" + n}
        onClick={() => setOpen((v) => !v)}
      >
        <sup aria-hidden="true">{n}</sup>
      </button>
      {open ? (
        <span className="topic-note-peek" id={peekId} role="note" data-testid={"topic-note-peek-" + n}>
          <span className="topic-note-peek-text">
            <strong>Note {n}.</strong> {text}
          </span>
          <a className="topic-note-peek-jump" href={"#" + noteId}>
            See all notes ↓
          </a>
        </span>
      ) : null}
    </span>
  );
}
