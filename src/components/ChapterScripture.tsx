"use client";

import { ChapterNarration } from "@/components/ChapterNarration";
import { JourneyListenButton } from "@/components/JourneyListenButton";
import { ScripturePane } from "@/components/scripture/ScripturePane";
import { BsbPublicDomainNote } from "@/components/scripture/ScriptureText";
import { useAppSettings } from "@/components/useAppSettings";
import { DIVINE_SPEAKERS } from "@/lib/scenes/narrationScripts";
import type { BsbVerse } from "@/lib/scripture/bsbGenesis";
import type { MeasuredTimings, SpeechSegment } from "@/lib/speech/audioMap";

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
}: {
  book?: string;
  chapter: number;
  verses: BsbVerse[];
  audio?: { id: string; src: string; segments: SpeechSegment[]; measuredTimings?: MeasuredTimings };
  segments?: SpeechSegment[];
}) {
  const settings = useAppSettings();
  const reference = `${book} ${chapter}`;
  const speakerSegments = audio?.segments ?? segments;
  if (audio && audio.measuredTimings && settings.translation === "bsb" && settings.narration) {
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
        />
        <BsbPublicDomainNote />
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
          speakerSegments?.some(
            (s) => s.speaker === "the_lord" || s.speaker === "jesus" || s.speaker === "child_jesus",
          )
            ? ["the_lord", "jesus", "child_jesus"]
            : undefined
        }
      />
    </>
  );
}
