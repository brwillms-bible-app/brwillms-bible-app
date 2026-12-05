"use client";

import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { LISTEN_RESUME_PLAY_EVENT, clearListenResume, saveListenResume, shouldSaveResume } from "@/lib/listenResume";

import { useEffect, useMemo, useRef, useState } from "react";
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
  const [speed, cycleSpeed] = usePlaybackSpeed();
  const [here, setHere] = useState<string | undefined>(undefined);
  useEffect(() => setHere(window.location.pathname), []);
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

  return (
    <section className="scripture-text" data-testid="scripture-text" aria-label={`${book} ${chapter}`}>
      <div className="journey-listen scene-listen-top">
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
          onPause={() => {
            setPlaying(false);
            setNarrationPlaying("verses", false);
            listen.onPause();
            wakeLock.release();
            saveResume();
          }}
          onEnded={() => {
            if (here) clearListenResume(here);
            listen.onEnded();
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
      {here ? <ContinueListeningBar here={here} hidden={playing} /> : null}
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
    </section>
  );
}
