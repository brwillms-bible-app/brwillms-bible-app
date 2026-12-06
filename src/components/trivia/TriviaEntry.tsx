"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  TRIVIA_EVENT,
  TRIVIA_STORAGE_KEY,
  getTriviaSet,
  readTriviaRecord,
  SECTION_PRACTICE_NOTE,
  SECTION_PRACTICE_NOTE_SR,
  checkpointsOf,
  triviaEntryLabel,
  triviaHref,
  type TriviaBookRecord,
} from "@/lib/trivia";

/**
 * Optional trivia button on a book page when that book has a trivia set. Its label follows the reader's attempt:
 * before reading the first time, after reading on every later visit. It never locks anything.
 */
export function TriviaEntry({ slug }: { slug: string }) {
  const set = getTriviaSet(slug);
  const [record, setRecord] = useState<TriviaBookRecord | undefined>(undefined);

  useEffect(() => {
    const sync = () => setRecord(readTriviaRecord(slug));
    sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === TRIVIA_STORAGE_KEY) sync();
    };
    window.addEventListener(TRIVIA_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(TRIVIA_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [slug]);

  if (!set) return null;
  const entry = triviaEntryLabel(set.book, set.questions.length, record);

  return (
    <section className="trivia-entry" data-testid="trivia-entry" data-attempt={entry.kind} aria-label={`${set.book} quiz`}>
      <Link href={triviaHref(slug)} className="trivia-btn trivia-btn-primary trivia-entry-btn">
        {entry.label}
      </Link>
      {entry.locked && (
        <p className="trivia-entry-locked" data-testid="trivia-before-locked">
          <span aria-hidden="true">🔒 </span>
          {entry.locked}
        </p>
      )}
      <p className="trivia-entry-detail">
        {entry.detail} Reading and your card album are never locked behind it.
      </p>
      {checkpointsOf(set).length > 0 && (
        <p className="trivia-entry-detail trivia-entry-sections" data-testid="trivia-section-note">
          <span aria-hidden="true">{SECTION_PRACTICE_NOTE}</span>
          <span className="sr-only">{SECTION_PRACTICE_NOTE_SR}</span>
        </p>
      )}
    </section>
  );
}
