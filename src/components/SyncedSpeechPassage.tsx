"use client";

import { useEffect, useRef, useState } from "react";
import { isRedLetterSpeaker, type LaidOutVerse } from "@/lib/speech/sync";
import {
  GOD_SPEAKERS,
  JESUS_SPEAKER,
  CHILD_JESUS_SPEAKER,
  WORD_BECAME_FLESH_VERSE,
  childJesusRunStarts,
  godRunStarts,
  jesusRunStartAt,
  jesusRunStarts,
  runStartAt,
  showsWordBecameFlesh,
} from "@/lib/speech/jesusMark";
import { ChildJesusMark, JesusMark, LordLightMark, WordBecameFleshMark } from "@/components/scripture/JesusMark";
import { useReadAlongFollow } from "./useReadAlongFollow";
import {
  ACTIVE_VERSE_ANNOUNCE_MS,
  activeVerseLabel,
  verseAnnounceDelay,
} from "@/lib/activeVerseAnnounce";
import { Fragment } from "react";
import { InlineSceneHeadingItem, useInlineSceneHeadings } from "@/components/book/InlineSceneHeadings";

interface Props {
  verses: LaidOutVerse[];
  /** Currently playing verse number, or -1 when nothing is highlighted. */
  activeVerse: number;
  redLetterSpeakers?: readonly string[];
  /** When false, auto-follow does not scroll (paused or no audio). */
  playing?: boolean;
  /** Book and chapter, e.g. "John 1", used to announce "John 1:14" rather than the verse text. */
  verseReferencePrefix?: string;
}

function useThrottledVerseAnnouncement(activeVerse: number, prefix?: string): string {
  const [text, setText] = useState("");
  const lastAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (activeVerse <= 0) return;
    const msg = activeVerseLabel(prefix, activeVerse);
    if (!msg) return;
    const wait = verseAnnounceDelay(lastAt.current, Date.now(), ACTIVE_VERSE_ANNOUNCE_MS);
    const fire = () => {
      lastAt.current = Date.now();
      setText(msg);
    };
    if (wait === 0) {
      fire();
      return;
    }
    timer.current = setTimeout(fire, wait);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [activeVerse, prefix]);

  return text;
}

export function SyncedSpeechPassage({
  verses,
  activeVerse,
  redLetterSpeakers,
  playing = false,
  verseReferencePrefix,
}: Props) {
  const { activeRef, following, resume } = useReadAlongFollow(activeVerse, playing);
  const showFollowPill = !following && (playing || activeVerse > 0);
  const markJesus = isRedLetterSpeaker(JESUS_SPEAKER, redLetterSpeakers);
  const jesusStarts = markJesus ? jesusRunStarts(verses) : new Map();
  const markChild = isRedLetterSpeaker(CHILD_JESUS_SPEAKER, redLetterSpeakers);
  const childStarts = markChild ? childJesusRunStarts(verses) : new Map();
  const markGod = GOD_SPEAKERS.some((speaker) => isRedLetterSpeaker(speaker, redLetterSpeakers));
  const godStarts = markGod ? godRunStarts(verses) : new Map();
  // The cross and light together appear only on John 1:14, "The Word Became Flesh".
  const markWord = showsWordBecameFlesh(verses, verseReferencePrefix);
  const announcement = useThrottledVerseAnnouncement(activeVerse, verseReferencePrefix);
  const inlineScenes = useInlineSceneHeadings();

  return (
    <>
      <p className="sr-only" aria-live="polite" aria-atomic="true" data-testid="active-verse-live">
        {announcement}
      </p>
      <ol
        className="verses speech-verses"
        data-testid="synced-passage"
        data-active-verse={activeVerse}
        data-following={following ? "true" : "false"}
      >
        {verses.map((v) => {
          const isActive = activeVerse === v.number;
          const inlineHeading = inlineScenes.state ? inlineScenes.before(v.number) : undefined;
          const verseItem = (
            <li
              key={v.number}
              id={`v${v.number}`}
              value={v.number}
              data-verse={v.number}
              ref={isActive ? activeRef : undefined}
              className={isActive ? "speech-verse-active" : undefined}
              aria-current={isActive ? "true" : undefined}
            >
              <sup>{v.number}</sup>{" "}
              {v.parts.map((part, i) => {
                const classes = [
                  isActive ? "speech-seg-active" : "",
                  isRedLetterSpeaker(part.speaker, redLetterSpeakers) ? "speech-red-letter" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                const runStart = markJesus ? jesusRunStartAt(jesusStarts, v.number, i) : undefined;
                const childStart = markChild ? runStartAt(childStarts, v.number, i) : undefined;
                const godStart = markGod ? runStartAt(godStarts, v.number, i) : undefined;
                const wordMark = markWord && v.number === WORD_BECAME_FLESH_VERSE && i === 0;
                return (
                  <span
                    key={i}
                    data-speaker={part.speaker}
                    data-speech-segment={part.segmentIndex}
                    className={classes || undefined}
                  >
                    {runStart ? <JesusMark first={runStart.first} /> : null}
                    {childStart ? <ChildJesusMark /> : null}
                    {godStart ? <LordLightMark first={godStart.first} speaker={godStart.speaker} /> : null}
                    {wordMark ? <WordBecameFleshMark /> : null}
                    {part.text}
                  </span>
                );
              })}
            </li>
          );
          return inlineHeading ? (
            <Fragment key={`scene-${inlineHeading.id}-${v.number}`}>
              <InlineSceneHeadingItem heading={inlineHeading} state={inlineScenes.state!} />
              {verseItem}
            </Fragment>
          ) : (
            verseItem
          );
        })}
      </ol>
      {showFollowPill ? (
        <button
          type="button"
          className="follow-along-pill"
          data-testid="follow-along"
          onClick={resume}
        >
          Follow along
        </button>
      ) : null}
    </>
  );
}
