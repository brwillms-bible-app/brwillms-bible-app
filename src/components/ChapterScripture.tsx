"use client";

import { useEffect } from "react";
import { ChapterNarration } from "@/components/ChapterNarration";
import { JourneyListenButton } from "@/components/JourneyListenButton";
import { ScripturePane } from "@/components/scripture/ScripturePane";
import { BsbPublicDomainNote } from "@/components/scripture/ScriptureText";
import { useAppSettings } from "@/components/useAppSettings";
import { DIVINE_SPEAKERS } from "@/lib/scenes/divineSpeakers";
import type { BsbVerse } from "@/lib/scripture/bsbGenesis";
import type { MeasuredTimings, SpeechSegment } from "@/lib/speech/audioMap";
import { InlineSceneHeadingsProvider } from "@/components/book/InlineSceneHeadings";
import type { InlineSceneHeading, InlineSceneStyle } from "@/lib/inlineSceneHeadings";

/**
 * Chapter page body. With the BSB selected and narration on, a chapter that has a saved, timed
 * recording gets the verse-synced read-along (ChapterNarration). Otherwise the translation-aware
 * ScripturePane shows the chosen text. Speaker marks (the LORD in bold blue) still apply when
 * segments are provided, even if there is no audio yet.
 */
export function ChapterScripture({
  chapter,
  verses,
  audio,
  segments,
  book = "Genesis",
  inlineScenes,
  inlineStyle = "expand",
}: {
  book?: string;
  chapter: number;
  verses: BsbVerse[];
  audio?: { id: string; src: string; segments: SpeechSegment[]; measuredTimings?: MeasuredTimings };
  segments?: SpeechSegment[];
  /** Inline scene subheadings prototype (all 8 built books); empty/undefined for every other book. */
  inlineScenes?: InlineSceneHeading[];
  /** Which of the three trio directions to show (all 8 built books only). */
  inlineStyle?: InlineSceneStyle;
}) {
  const settings = useAppSettings();
  const reference = `${book} ${chapter}`;
  const speakerSegments = audio?.segments ?? segments;
  const hasReaderBar = Boolean(audio && audio.measuredTimings && settings.translation === "bsb" && settings.narration);
  // The server marks chapters that have audio data-reader="fixed" (so first paint is already the fixed reader).
  // If narration is off or another translation is chosen there is no bar, so fall back to the normal page.
  useEffect(() => {
    const page = document.querySelector(".chapter-page[data-reader]");
    if (page) page.setAttribute("data-reader", hasReaderBar ? "fixed" : "scroll");
    if (!hasReaderBar) return;
    // Fixed reader: on tall phones, tablets, and desktop the page itself never scrolls (only
    // .reader-scroll does). A native #hash jump or focus() can still nudge an overflow:hidden
    // page, so put it back. Shorter phone viewports (see friday-fixes.css) scroll the page, so
    // do not lock them. Keep this query in sync with that stylesheet.
    const reset = () => {
      const fixed = document.querySelector('.chapter-page[data-reader="fixed"]');
      // Wide study dashboard (>= 1200px, dashboard-redesign.css) lets the whole page scroll, so never snap it back (UW3).
      const locksPage =
        window.matchMedia("(min-height: 800px), (min-height: 560px) and (min-width: 701px)").matches &&
        !window.matchMedia("(min-width: 1200px)").matches;
      if (fixed && window.scrollY !== 0 && locksPage) window.scrollTo(0, 0);
    };
    window.addEventListener("scroll", reset, { passive: true });
    return () => window.removeEventListener("scroll", reset);
  }, [hasReaderBar]);
  const body = renderBody();
  if (inlineScenes && inlineScenes.length > 0) {
    return (
      <InlineSceneHeadingsProvider headings={inlineScenes} bookName={book} chapter={chapter} style={inlineStyle}>
        {body}
      </InlineSceneHeadingsProvider>
    );
  }
  return body;

  function renderBody() {
  if (hasReaderBar && audio && audio.measuredTimings) {
    return (
      <>
        <ChapterNarration
          book={book}
          chapter={chapter}
          audioSrc={audio.src}
          sourceId={audio.id}
          verses={verses.map((v) => ({ number: v.verse, text: v.text }))}
          segments={audio.segments}
          measuredTimings={audio.measuredTimings}
          redLetterSpeakers={DIVINE_SPEAKERS}
          footer={<BsbPublicDomainNote />}
        />
      </>
    );
  }
  return (
    <>
      {audio ? <JourneyListenButton sourceId={audio.id} audioSrc={audio.src} label={`Listen to ${reference}`} /> : null}
      <ScripturePane
        reference={reference}
        verses={verses}
        segments={speakerSegments}
        redLetterSpeakers={
          speakerSegments?.some((s) => (DIVINE_SPEAKERS as readonly string[]).includes(s.speaker))
            ? DIVINE_SPEAKERS
            : undefined
        }
      />
    </>
  );
  }
}
