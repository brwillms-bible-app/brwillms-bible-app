"use client";

import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import Link from "next/link";
import { ReaderPlayBar } from "@/components/ReaderPlayBar";
import {
  LISTEN_RESUME_PLAY_EVENT,
  clearListenResume,
  formatResumeTime,
  saveListenResume,
  shouldSaveResume,
} from "@/lib/listenResume";
import { resumeVerseFromHash, scaledSeekSeconds, verseStartSeconds } from "@/lib/speech/resumeVerse";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DivineSpeechLegend } from "@/components/scripture/JesusMark";
import { passageHasSpeaker } from "@/lib/speech/jesusMark";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { setNarrationPlaying } from "@/lib/speech/narrationActivity";
import type { SpeechSegment } from "@/lib/speech/segments";
import {
  activeVerseNumber,
  layoutVersesWithSegments,
  scaleTimings,
  timingsFromFrameCounts,
  verseTimingsFromLayout,
} from "@/lib/speech/sync";
import { SyncedSpeechPassage } from "./SyncedSpeechPassage";
import { useAppSettings } from "./useAppSettings";
import { useListeningTracker } from "./useListeningTracker";
import { useScreenWakeLock } from "./useScreenWakeLock";
import { PLAN_PASSAGE_ENDED_EVENT } from "@/components/plans/PlanReadingEnd";
import { PlaybackSpeedChip, usePlaybackSpeed } from "@/components/PlaybackSpeedChip";

interface Props {
  book?: string;
  chapter: number;
  audioSrc: string;
  sourceId: string;
  verses: { number: number; text: string }[];
  segments: SpeechSegment[];
  measuredTimings: { sampleRate: number; frames: number[] };
  redLetterSpeakers?: readonly string[];
  /** Rendered at the end of the scrolling text (attribution, copyright). */
  footer?: ReactNode;
}

/**
 * Chapter-page listen button plus verse-synced read-along for a saved AAC recording.
 * Plays the static /audio file directly and never calls ElevenLabs.
 */
export function ChapterNarration({
  book = "Genesis",
  chapter,
  audioSrc,
  sourceId,
  verses,
  segments,
  measuredTimings,
  redLetterSpeakers,
  footer,
}: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [activeVerse, setActiveVerse] = useState(-1);
  const label = `Listen to ${book} ${chapter}`;
  // Chapter listening counts toward the dashboard minutes (pba.listening.v1), not toward scenes heard.
  const listen = useListeningTracker(`chapter:${book.toLowerCase()}-${chapter}`);
  const settings = useAppSettings();
  const wakeLock = useScreenWakeLock(settings.keepScreenOnWhileListening, playing);
  const [speed, cycleSpeed, chooseSpeed] = usePlaybackSpeed();
  const [here, setHere] = useState<string | undefined>(undefined);
  useEffect(() => setHere(window.location.pathname), []);
  // Resume verse for the inline "Listen from verse N" bar: only from a #vN hash (default: no hash, no bar).
  const [resumeVerse, setResumeVerse] = useState<number | undefined>(undefined);
  // True after the bar started playback, so a pause then tap continues instead of jumping back to the verse.
  const [barStarted, setBarStarted] = useState(false);
  const [pauseTime, setPauseTime] = useState(0);
  const verseNumbers = useMemo(() => verses.map((v) => v.number), [verses]);
  // Layout effect so the reserved row exists before first paint and the hash scroll lands with the bar in view.
  useLayoutEffect(() => {
    const read = () => setResumeVerse(resumeVerseFromHash(window.location.hash, verseNumbers));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [verseNumbers]);
  const saveResume = () => {
    const el = audioRef.current;
    if (!el || typeof window === "undefined") return;
    if (shouldSaveResume(el.currentTime, el.duration)) {
      saveListenResume({ href: window.location.pathname, label: `${book} ${chapter}`, time: el.currentTime });
    }
  };
  const saveResumeRef = useRef(saveResume);
  saveResumeRef.current = saveResume;
  useEffect(() => {
    const onHide = () => {
      if (audioRef.current && !audioRef.current.paused) saveResumeRef.current();
    };
    window.addEventListener("pagehide", onHide);
    const onResume = (event: Event) => {
      const time = (event as CustomEvent<{ time?: number }>).detail?.time;
      const el = audioRef.current;
      if (!el || typeof time !== "number") return;
      if (!el.getAttribute("src")) el.src = audioSrc;
      const seek = () => {
        el.currentTime = time;
      };
      if (el.readyState >= 1) seek();
      else el.addEventListener("loadedmetadata", seek, { once: true });
      announceAudioStart("verses");
      void el.play().catch(() => setError("Could not play audio."));
    };
    window.addEventListener(LISTEN_RESUME_PLAY_EVENT, onResume);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener(LISTEN_RESUME_PLAY_EVENT, onResume);
      onHide();
    };
  }, [audioSrc]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  const laidOut = useMemo(() => layoutVersesWithSegments(verses, segments), [verses, segments]);
  const baseTimings = useMemo(
    () => timingsFromFrameCounts(measuredTimings.frames, measuredTimings.sampleRate ?? 44100),
    [measuredTimings],
  );
  const segmentTimings = duration > 0 ? scaleTimings(baseTimings, duration) : baseTimings;
  const verseTimings = verseTimingsFromLayout(laidOut, segmentTimings);
  const baseVerseTimings = useMemo(() => verseTimingsFromLayout(laidOut, baseTimings), [laidOut, baseTimings]);
  const baseTotal = useMemo(() => baseTimings.reduce((n, row) => n + row.duration, 0), [baseTimings]);

  useEffect(() => {
    return () => {
      setNarrationPlaying("verses", false);
      const el = audioRef.current;
      if (!el) return;
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, []);

  useEffect(() => onOtherAudioStart("verses", () => audioRef.current?.pause()), []);

  const syncFromAudio = () => {
    const el = audioRef.current;
    if (!el || !verseTimings.length) return;
    if (Number.isFinite(el.duration) && el.duration > 0 && el.duration !== duration) {
      setDuration(el.duration);
    }
    setActiveVerse(activeVerseNumber(verseTimings, el.currentTime));
  };

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused && el.getAttribute("src")) {
      el.pause();
      return;
    }
    setError(null);
    setBarStarted(false);
    el.src = audioSrc;
    announceAudioStart("verses");
    const attempt = el.play();
    wakeLock.acquire();
    if (attempt) {
      attempt.catch(() => {
        setError("Could not play audio.");
        wakeLock.release();
      });
    }
  };

  /** Inline bar: play the saved chapter recording from the start of the resume verse (same file, same element). */
  const playFromVerse = (verse: number | undefined) => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.paused && el.getAttribute("src")) {
      el.pause();
      return;
    }
    setError(null);
    announceAudioStart("verses");
    if (barStarted && el.getAttribute("src") && el.currentTime > 0) {
      wakeLock.acquire();
      void el.play().catch(() => {
        setError("Could not play audio.");
        wakeLock.release();
      });
      return;
    }
    const baseStart = verse === undefined ? undefined : verseStartSeconds(baseVerseTimings, verse);
    setBarStarted(true);
    // Set src and play inside the tap handler so iOS Safari allows playback, then seek once the file's length is known.
    el.src = audioSrc;
    if (baseStart !== undefined && baseStart > 0) {
      const seek = () => {
        el.currentTime = scaledSeekSeconds(baseStart, baseTotal, el.duration);
      };
      if (el.readyState >= 1) seek();
      else el.addEventListener("loadedmetadata", seek, { once: true });
    }
    const attempt = el.play();
    wakeLock.acquire();
    if (attempt) {
      attempt.catch(() => {
        setError("Could not play audio.");
        wakeLock.release();
        setBarStarted(false);
      });
    }
  };

  return (
    <section className="scripture-text" data-testid="scripture-text" aria-label={`${book} ${chapter}`}>
      <div className="journey-listen scene-listen-top reader-top-listen">
        <button
          type="button"
          className="journey-listen-btn"
          onClick={toggle}
          aria-label={label}
          aria-pressed={playing}
          data-testid="journey-listen"
          data-listen-source={sourceId}
        >
          {playing ? "⏸ Pause" : "🔊 Listen"}
        </button>
        <PlaybackSpeedChip speed={speed} onCycle={cycleSpeed} />
        <audio
          ref={audioRef}
          preload="metadata"
          onPlay={(e) => {
            e.currentTarget.playbackRate = speed;
            setPlaying(true);
            setNarrationPlaying("verses", true);
            listen.onPlay(e);
            wakeLock.acquire();
          }}
          onPause={(e) => {
            setPauseTime(e.currentTarget.currentTime);
            setPlaying(false);
            setNarrationPlaying("verses", false);
            listen.onPause();
            wakeLock.release();
            saveResume();
          }}
          onEnded={() => {
            if (here) clearListenResume(here);
            listen.onEnded();
            setBarStarted(false);
            setPlaying(false);
            setNarrationPlaying("verses", false);
            setActiveVerse(-1);
            wakeLock.release();
            if (typeof window !== "undefined") {
              window.dispatchEvent(new Event(PLAN_PASSAGE_ENDED_EVENT));
            }
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            syncFromAudio();
            listen.onTimeUpdate(e);
          }}
        />
        {error && <div className="banner error">{error}</div>}
      </div>
      <ReaderPlayBar
        title={`${book} ${chapter}`}
        verse={resumeVerse}
        startLabel={
          resumeVerse !== undefined || (!playing && barStarted)
            ? formatResumeTime(
                !playing && barStarted
                  ? pauseTime
                  : resumeVerse !== undefined
                    ? (verseStartSeconds(verseTimings, resumeVerse) ?? 0)
                    : 0,
              )
            : undefined
        }
        playing={playing}
        resumable={!playing && barStarted}
        activeVerse={activeVerse}
        speed={speed}
        onToggle={() => playFromVerse(resumeVerse)}
        onSpeed={chooseSpeed}
      />
      {/* A verse hash wins: with #vN the bar says "Listen from verse N"; the stored-time bar only shows without a hash. */}
      {here ? <ContinueListeningBar here={here} hidden={playing || resumeVerse !== undefined} /> : null}
      {/* The reading window. In the fixed-viewport reader this is the only thing that scrolls. */}
      <div className="reader-scroll" data-testid="reader-scroll" tabIndex={0} role="region" aria-label={`${book} ${chapter} text`}>
      <SyncedSpeechPassage
        verses={laidOut}
        activeVerse={activeVerse}
        playing={playing}
        redLetterSpeakers={redLetterSpeakers}
        verseReferencePrefix={`${book} ${chapter}`}
      />
      {redLetterSpeakers && redLetterSpeakers.length > 0 && (
        <DivineSpeechLegend
          hasLord={passageHasSpeaker(laidOut, "the_lord")}
          hasJesus={passageHasSpeaker(laidOut, "jesus")}
        />
      )}
      {footer}
      <p className="reader-footnote">
        <Link href="/copyright">Copyright &amp; Terms</Link>
      </p>
      </div>
    </section>
  );
}
