"use client";

import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import Link from "next/link";
import { ReaderPlayBar } from "@/components/ReaderPlayBar";
import {
  LISTEN_RESUME_EVENT,
  LISTEN_RESUME_PLAY_EVENT,
  clearListenResume,
  formatResumeTime,
  readListenResume,
  saveListenResume,
  shouldSaveResume,
  type ListenResume,
} from "@/lib/listenResume";
import { writeLastPosition } from "@/lib/continueProgress";
import {
  BUFFERING_SHOW_AFTER_MS,
  LISTEN_PLACE_EVENT,
  isStalledProgress,
  placeHash,
  recoveryStartSeconds,
  retryDelayMs,
  savedPlaceForPage,
  savedPlaceMatchesHash,
  shouldSavePlace,
  type ListenStatus,
} from "@/lib/speech/listenRecovery";
import { claimHomeHandoff } from "@/lib/speech/homeAudioHandoff";
import { resumeVerseFromHash, scaledSeekSeconds, verseStartSeconds } from "@/lib/speech/resumeVerse";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DivineSpeechLegend } from "@/components/scripture/JesusMark";
import { divineLegendFlags } from "@/lib/speech/jesusMark";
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
import { useFloatingPlayer } from "@/components/useFloatingPlayer";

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
 *
 * Keeping the listener's place: the verse and time are saved about every 5 seconds while audio plays, when the
 * page is hidden, on pause, and when the reader leaves the chapter (for example by tapping "View the scene"),
 * and the page address carries #vN for the verse being read so Back returns to it.
 *
 * Stalls and drops: if the stream stops moving, errors out or the network drops, the bar says so
 * (Buffering / Reconnecting / Connection lost) instead of looking like it is playing, reloads the same file
 * automatically with a short backoff and picks up at the saved time. After the last automatic try it
 * asks for one tap. A play() blocked by iOS (not inside a gesture) also falls back to that tap.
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
  const sectionRef = useRef<HTMLElement>(null);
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
  // The chapter's own path, captured at mount: by the time unmount cleanups run after a client navigation the
  // address bar may already point at the next page.
  const hereRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    hereRef.current = window.location.pathname;
    setHere(window.location.pathname);
  }, []);
  // Resume verse for the inline "Listen from verse N" bar: only from a #vN hash (default: no hash, no bar).
  const [resumeVerse, setResumeVerse] = useState<number | undefined>(undefined);
  // True after the bar started playback, so a pause then tap continues instead of jumping back to the verse.
  const [barStarted, setBarStarted] = useState(false);
  const [pauseTime, setPauseTime] = useState(0);
  const [status, setStatusState] = useState<ListenStatus>("ok");
  const statusRef = useRef<ListenStatus>("ok");
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [savedResume, setSavedResume] = useState<ListenResume | null>(null);
  const verseNumbers = useMemo(() => verses.map((v) => v.number), [verses]);
  // Layout effect so the reserved row exists before first paint and the hash scroll lands with the bar in view.
  useLayoutEffect(() => {
    const read = () => setResumeVerse(resumeVerseFromHash(window.location.hash, verseNumbers));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [verseNumbers]);

  const setStatus = (next: ListenStatus) => {
    statusRef.current = next;
    setStatusState(next);
  };

  /** Latest known place, kept current from the element so cleanups never depend on audioRef (null at unmount). */
  const placeRef = useRef<{ time: number; verse: number | undefined; duration: number }>({ time: 0, verse: undefined, duration: 0 });
  const lastSavedAtRef = useRef<number | null>(null);

  const readPlaceFromElement = () => {
    const el = audioRef.current;
    if (!el) return;
    if (Number.isFinite(el.currentTime) && el.currentTime > 0) placeRef.current.time = el.currentTime;
    if (Number.isFinite(el.duration) && el.duration > 0) placeRef.current.duration = el.duration;
  };

  /** Write the saved place (Continue listening time + verse) from the latest known state. */
  const savePlace = () => {
    if (typeof window === "undefined") return;
    const path = hereRef.current;
    if (!path) return;
    const { time, duration: total } = placeRef.current;
    if (!shouldSaveResume(time, total || Number.NaN)) return;
    lastSavedAtRef.current = Date.now();
    saveListenResume({ href: path, label: `${book} ${chapter}`, time });
    const verse = placeRef.current.verse;
    writeLastPosition({ href: `${path}${placeHash(verse)}`, verse });
  };
  const savePlaceRef = useRef(savePlace);
  savePlaceRef.current = savePlace;
  /** Pause button / pause event / page hidden: capture the element's time first, then save. */
  const saveResume = () => {
    readPlaceFromElement();
    savePlace();
  };

  // Keep the page address on the verse being read, so Back from a scene (or a reload) lands on it.
  const lastHashVerseRef = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!playing || activeVerse < 1) return;
    if (lastHashVerseRef.current === activeVerse) return;
    lastHashVerseRef.current = activeVerse;
    const path = hereRef.current;
    if (!path || window.location.pathname !== path) return;
    try {
      window.history.replaceState(window.history.state, "", `${path}${window.location.search}${placeHash(activeVerse)}`);
    } catch {
      /* A browser that refuses replaceState just keeps the old address. */
    }
    window.dispatchEvent(new CustomEvent(LISTEN_PLACE_EVENT, { detail: { verse: activeVerse } }));
  }, [activeVerse, playing]);

  useEffect(() => {
    const sync = () => setSavedResume(readListenResume());
    sync();
    window.addEventListener(LISTEN_RESUME_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(LISTEN_RESUME_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  /** True while the listener wants audio playing: set by a play tap, cleared by their pause, the end, or unmount. */
  const wantsPlayRef = useRef(false);
  const attemptRef = useRef(0);
  const recoveringRef = useRef(false);
  const internalPauseRef = useRef(false);
  const retryTimerRef = useRef<number | undefined>(undefined);
  const bufferTimerRef = useRef<number | undefined>(undefined);
  const watchdogRef = useRef<number | undefined>(undefined);
  const lastProgressRef = useRef<{ time: number; at: number }>({ time: -1, at: 0 });
  const stableFromRef = useRef(0);
  const waitingOnlineRef = useRef<(() => void) | null>(null);
  const recoverRef = useRef<() => void>(() => {});

  const clearRecoveryTimers = () => {
    window.clearTimeout(retryTimerRef.current);
    window.clearTimeout(bufferTimerRef.current);
    retryTimerRef.current = undefined;
    bufferTimerRef.current = undefined;
    if (waitingOnlineRef.current) {
      window.removeEventListener("online", waitingOnlineRef.current);
      waitingOnlineRef.current = null;
    }
  };

  const stopWatchdog = () => {
    window.clearInterval(watchdogRef.current);
    watchdogRef.current = undefined;
  };

  const cancelRecovery = () => {
    clearRecoveryTimers();
    stopWatchdog();
    recoveringRef.current = false;
    attemptRef.current = 0;
    setRetryAttempt(0);
    if (statusRef.current !== "ok") setStatus("ok");
  };

  const noteProgress = (el: HTMLAudioElement) => {
    if (el.currentTime !== lastProgressRef.current.time) {
      lastProgressRef.current = { time: el.currentTime, at: Date.now() };
      if (statusRef.current !== "ok" && !el.paused) {
        clearRecoveryTimers();
        recoveringRef.current = false;
        setStatus("ok");
      }
      if (attemptRef.current > 0 && el.currentTime - stableFromRef.current >= 3) {
        attemptRef.current = 0;
        setRetryAttempt(0);
      }
    }
  };

  /** Mark "playing but nothing is coming": show Buffering only if it lasts, so a blip does not flicker. */
  const beginBuffering = () => {
    if (!wantsPlayRef.current || statusRef.current !== "ok" || bufferTimerRef.current !== undefined) return;
    bufferTimerRef.current = window.setTimeout(() => {
      bufferTimerRef.current = undefined;
      const el = audioRef.current;
      if (el && wantsPlayRef.current && statusRef.current === "ok" && !el.paused && el.readyState < 3) setStatus("buffering");
    }, BUFFERING_SHOW_AFTER_MS);
  };

  const giveUp = () => {
    clearRecoveryTimers();
    stopWatchdog();
    recoveringRef.current = false;
    wantsPlayRef.current = false;
    setStatus("failed");
    const el = audioRef.current;
    if (el && !el.paused) {
      internalPauseRef.current = true;
      el.pause();
      internalPauseRef.current = false;
    }
    setPlaying(false);
    setNarrationPlaying("verses", false);
    wakeLock.release();
  };

  /** Reload the same file, jump to `time`, and play. Used by retries and by the tap-to-retry. */
  const reloadAt = (time: number): Promise<void> | undefined => {
    const el = audioRef.current;
    if (!el) return undefined;
    internalPauseRef.current = true;
    el.src = audioSrc;
    el.load();
    internalPauseRef.current = false;
    const seek = () => {
      el.currentTime = recoveryStartSeconds(time, el.duration);
    };
    if (el.readyState >= 1) seek();
    else el.addEventListener("loadedmetadata", seek, { once: true });
    lastProgressRef.current = { time: -1, at: Date.now() };
    stableFromRef.current = recoveryStartSeconds(time);
    announceAudioStart("verses");
    return el.play();
  };

  const startWatchdog = () => {
    if (watchdogRef.current !== undefined) return;
    watchdogRef.current = window.setInterval(() => {
      const el = audioRef.current;
      if (!el || !wantsPlayRef.current) return;
      if (
        isStalledProgress({
          lastProgressAt: lastProgressRef.current.at,
          now: Date.now(),
          paused: el.paused && statusRef.current === "ok",
          ended: el.ended,
          seeking: el.seeking,
        })
      ) {
        recoverRef.current();
      }
    }, 1000);
  };

  /** Schedule the next automatic retry (or give up after the last one). */
  const recover = () => {
    if (!wantsPlayRef.current || recoveringRef.current) return;
    const el = audioRef.current;
    if (!el) return;
    readPlaceFromElement();
    const attempt = attemptRef.current;
    const delay = retryDelayMs(attempt);
    if (delay === undefined) {
      giveUp();
      return;
    }
    recoveringRef.current = true;
    window.clearTimeout(bufferTimerRef.current);
    bufferTimerRef.current = undefined;
    setStatus("retrying");
    setRetryAttempt(attempt + 1);
    const known = placeRef.current.time;
    const run = () => {
      retryTimerRef.current = undefined;
      if (waitingOnlineRef.current) {
        window.removeEventListener("online", waitingOnlineRef.current);
        waitingOnlineRef.current = null;
      }
      if (!wantsPlayRef.current) return;
      attemptRef.current = attempt + 1;
      recoveringRef.current = false;
      const started = reloadAt(known);
      started?.catch((err: unknown) => {
        // Safari may refuse a play() that is not inside a tap. Ask for the tap instead of looping.
        if ((err as { name?: string } | undefined)?.name === "NotAllowedError") giveUp();
        else if (wantsPlayRef.current) recoverRef.current();
      });
    };
    retryTimerRef.current = window.setTimeout(() => {
      // Offline: wait for the network to come back rather than burning retries.
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        retryTimerRef.current = undefined;
        waitingOnlineRef.current = run;
        window.addEventListener("online", run, { once: true });
        return;
      }
      run();
    }, delay);
  };
  recoverRef.current = recover;

  /** The listener tapped to retry after "Connection lost": try again right now, inside the tap. */
  const manualRetry = () => {
    const el = audioRef.current;
    if (!el) return;
    clearRecoveryTimers();
    attemptRef.current = 0;
    recoveringRef.current = false;
    setRetryAttempt(0);
    setError(null);
    setStatus("ok");
    wantsPlayRef.current = true;
    setBarStarted(true);
    wakeLock.acquire();
    startWatchdog();
    const started = reloadAt(placeRef.current.time);
    started?.catch((err: unknown) => {
      if ((err as { name?: string } | undefined)?.name === "NotAllowedError") giveUp();
      else if (wantsPlayRef.current) recoverRef.current();
    });
  };

  /** The listener paused on purpose: stop retrying and stay paused. */
  const userPause = () => {
    wantsPlayRef.current = false;
    cancelRecovery();
    audioRef.current?.pause();
  };

  useEffect(() => {
    const onOnline = () => {
      if (statusRef.current !== "failed" || !audioRef.current) return;
      manualRetry();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [audioSrc]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden" && audioRef.current && !audioRef.current.paused) saveResume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const onHide = () => {
      if (audioRef.current && !audioRef.current.paused) saveResume();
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
      wantsPlayRef.current = true;
      setBarStarted(true);
      lastProgressRef.current = { time: -1, at: Date.now() };
      startWatchdog();
      void el.play().catch(() => setError("Could not play audio."));
    };
    window.addEventListener(LISTEN_RESUME_PLAY_EVENT, onResume);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener(LISTEN_RESUME_PLAY_EVENT, onResume);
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

  // Leaving the chapter (a Link such as "View the scene", Back, closing the tab): save the place first, then stop
  // the audio. The element is captured here, not read in the cleanup, because React clears audioRef before cleanups.
  useEffect(() => {
    const el = audioRef.current;
    return () => {
      wantsPlayRef.current = false;
      clearRecoveryTimers();
      stopWatchdog();
      if (el && !el.paused && Number.isFinite(el.currentTime)) placeRef.current.time = el.currentTime;
      if (el && Number.isFinite(el.duration) && el.duration > 0) placeRef.current.duration = el.duration;
      if (el && !el.paused) savePlaceRef.current();
      setNarrationPlaying("verses", false);
      if (!el) return;
      internalPauseRef.current = true;
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, []);

  useEffect(() => onOtherAudioStart("verses", () => audioRef.current?.pause()), []);

  // Home Listen tap (Barry, Dec 21, 2026): adopt the chapter recording that was started on Home inside the tap,
  // so the audio keeps playing here and the verse highlight follows it. The hand-off element is not React's, so
  // its events are mirrored onto the same handlers React would have called on the rendered audio element.
  const handlersRef = useRef<{
    play: (el: HTMLAudioElement) => void;
    pause: (el: HTMLAudioElement) => void;
    ended: () => void;
    time: (el: HTMLAudioElement) => void;
    meta: (el: HTMLAudioElement) => void;
    error: () => void;
  } | null>(null);
  useLayoutEffect(() => {
    const own = audioRef.current;
    if (!own) return;
    const params = new URLSearchParams(own.ownerDocument.location.search);
    if (params.get("listen") !== "1") return;
    const el = claimHomeHandoff(audioSrc);
    if (!el) return;
    (audioRef as { current: HTMLAudioElement | null }).current = el;
    own.removeAttribute("src");
    const onPlay = () => handlersRef.current?.play(el);
    const onPause = () => handlersRef.current?.pause(el);
    const onEnded = () => handlersRef.current?.ended();
    const onTime = () => handlersRef.current?.time(el);
    const onMeta = () => handlersRef.current?.meta(el);
    const onError = () => handlersRef.current?.error();
    const seekIfNeeded = () => {
      const verse = resumeVerseFromHash(el.ownerDocument.location.hash, verseNumbers);
      if (verse === undefined || el.currentTime > 1) return;
      const baseStart = verseStartSeconds(baseVerseTimings, verse);
      if (baseStart !== undefined && baseStart > 0) el.currentTime = scaledSeekSeconds(baseStart, baseTotal, el.duration);
    };
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("error", onError);
    el.playbackRate = speed;
    wantsPlayRef.current = !el.paused;
    if (!el.paused) {
      setPlaying(true);
      setNarrationPlaying("verses", true);
      startWatchdog();
      lastProgressRef.current = { time: -1, at: Date.now() };
    }
    if (el.readyState >= 1) {
      seekIfNeeded();
      handlersRef.current?.meta(el);
    } else {
      el.addEventListener("loadedmetadata", seekIfNeeded, { once: true });
    }
    handlersRef.current?.time(el);
    // Drop the one-time flag so a reload or Back does not look for a hand-off that is gone.
    params.delete("listen");
    const q = params.toString();
    window.history.replaceState(window.history.state, "", own.ownerDocument.location.pathname + (q ? "?" + q : "") + own.ownerDocument.location.hash);
    return () => {
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("error", onError);
      el.removeEventListener("loadedmetadata", seekIfNeeded);
    };
    // Adopt once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const syncFromAudio = () => {
    const el = audioRef.current;
    if (!el || !verseTimings.length) return;
    if (Number.isFinite(el.duration) && el.duration > 0 && el.duration !== duration) {
      setDuration(el.duration);
    }
    const verse = activeVerseNumber(verseTimings, el.currentTime);
    if (!el.paused && el.currentTime > 0) {
      placeRef.current.time = el.currentTime;
      if (verse > 0) placeRef.current.verse = verse;
      if (Number.isFinite(el.duration) && el.duration > 0) placeRef.current.duration = el.duration;
    }
    setActiveVerse(verse);
  };

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (statusRef.current === "failed") {
      manualRetry();
      return;
    }
    if (!el.paused && el.getAttribute("src")) {
      userPause();
      return;
    }
    cancelRecovery();
    setError(null);
    setBarStarted(false);
    wantsPlayRef.current = true;
    lastProgressRef.current = { time: -1, at: Date.now() };
    startWatchdog();
    el.src = audioSrc;
    announceAudioStart("verses");
    const attempt = el.play();
    wakeLock.acquire();
    if (attempt) {
      attempt.catch(() => {
        wantsPlayRef.current = false;
        setError("Could not play audio.");
        wakeLock.release();
      });
    }
  };

  /** Start the saved chapter recording at `seconds` (inside a tap, so iOS Safari allows playback). */
  const startAtSeconds = (seconds: number) => {
    const el = audioRef.current;
    if (!el) return;
    setBarStarted(true);
    wantsPlayRef.current = true;
    lastProgressRef.current = { time: -1, at: Date.now() };
    startWatchdog();
    el.src = audioSrc;
    if (seconds > 0) {
      const seek = () => {
        el.currentTime = seconds;
      };
      if (el.readyState >= 1) seek();
      else el.addEventListener("loadedmetadata", seek, { once: true });
    }
    const attempt = el.play();
    wakeLock.acquire();
    if (attempt) {
      attempt.catch(() => {
        wantsPlayRef.current = false;
        setError("Could not play audio.");
        wakeLock.release();
        setBarStarted(false);
      });
    }
  };

  // The place saved for this chapter (time + the verse it falls in), offered as "Resume at verse N".
  const savedPlace = savedPlaceForPage(savedResume, here);
  const savedVerse = savedPlace ? activeVerseNumber(verseTimings, savedPlace.time) : -1;
  const offerSavedPlace =
    savedPlace !== null &&
    !playing &&
    !barStarted &&
    status === "ok" &&
    savedPlaceMatchesHash(savedVerse > 0 ? savedVerse : undefined, resumeVerse);

  /** Continue a paused recording exactly where it stopped. */
  const resumeInPlace = (el: HTMLAudioElement) => {
    wantsPlayRef.current = true;
    lastProgressRef.current = { time: el.currentTime, at: Date.now() };
    startWatchdog();
    wakeLock.acquire();
    void el.play().catch(() => {
      wantsPlayRef.current = false;
      setError("Could not play audio.");
      wakeLock.release();
    });
  };

  /** Floating play/pause: pause, retry, or continue from the paused spot, whichever control started the audio. */
  const floatingToggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (statusRef.current !== "failed" && el.paused && el.getAttribute("src") && el.currentTime > 0) {
      cancelRecovery();
      setError(null);
      setBarStarted(true);
      announceAudioStart("verses");
      resumeInPlace(el);
      return;
    }
    playFromVerse(resumeVerse);
  };
  useFloatingPlayer({
    id: "chapter",
    label: `${book} ${chapter}`,
    audioRef,
    rootRef: sectionRef,
    onToggle: floatingToggle,
    playing,
    status,
  });

  /** Bar: play the saved chapter recording from the saved place, else the resume verse, else the start. */
  const playFromVerse = (verse: number | undefined) => {
    const el = audioRef.current;
    if (!el) return;
    if (statusRef.current === "failed") {
      manualRetry();
      return;
    }
    if (!el.paused && el.getAttribute("src")) {
      userPause();
      return;
    }
    cancelRecovery();
    setError(null);
    announceAudioStart("verses");
    if (barStarted && el.getAttribute("src") && el.currentTime > 0) {
      resumeInPlace(el);
      return;
    }
    if (offerSavedPlace && savedPlace) {
      startAtSeconds(savedPlace.time);
      return;
    }
    const baseStart = verse === undefined ? undefined : verseStartSeconds(baseVerseTimings, verse);
    if (baseStart !== undefined && baseStart > 0) {
      setBarStarted(true);
      wantsPlayRef.current = true;
      lastProgressRef.current = { time: -1, at: Date.now() };
      startWatchdog();
      el.src = audioSrc;
      const seek = () => {
        el.currentTime = scaledSeekSeconds(baseStart, baseTotal, el.duration);
      };
      if (el.readyState >= 1) seek();
      else el.addEventListener("loadedmetadata", seek, { once: true });
      const attempt = el.play();
      wakeLock.acquire();
      if (attempt) {
        attempt.catch(() => {
          wantsPlayRef.current = false;
          setError("Could not play audio.");
          wakeLock.release();
          setBarStarted(false);
        });
      }
      return;
    }
    startAtSeconds(0);
  };

  const listenButtonText =
    status === "buffering"
      ? "⏳ Buffering…"
      : status === "retrying"
        ? "⏳ Reconnecting…"
        : status === "failed"
          ? "⚠ Tap to retry"
          : playing
            ? "⏸ Pause"
            : "🔊 Listen";

  return (
    <section ref={sectionRef} className="scripture-text" data-testid="scripture-text" aria-label={`${book} ${chapter}`}>
      <div className="journey-listen scene-listen-top reader-top-listen" data-float-anchor="chapter">
        <button
          type="button"
          className="journey-listen-btn"
          onClick={toggle}
          aria-label={label}
          aria-pressed={playing}
          data-testid="journey-listen"
          data-listen-source={sourceId}
          data-status={status}
        >
          {listenButtonText}
        </button>
        <PlaybackSpeedChip speed={speed} onCycle={cycleSpeed} />
        {(() => {
          handlersRef.current = {
            play: (el) => {
              el.playbackRate = speed;
              setPlaying(true);
              setNarrationPlaying("verses", true);
              listen.onPlay({ currentTarget: el } as unknown as Parameters<typeof listen.onPlay>[0]);
              wakeLock.acquire();
            },
            pause: (el) => {
              if (internalPauseRef.current) return;
              wantsPlayRef.current = false;
              cancelRecovery();
              setPauseTime(el.currentTime);
              setPlaying(false);
              setNarrationPlaying("verses", false);
              listen.onPause();
              wakeLock.release();
              saveResume();
            },
            ended: () => {
              wantsPlayRef.current = false;
              cancelRecovery();
              placeRef.current.time = 0;
              placeRef.current.verse = undefined;
              lastHashVerseRef.current = undefined;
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
            },
            time: () => {
              const el = audioRef.current;
              syncFromAudio();
              if (!el) return;
              noteProgress(el);
              if (!el.paused && shouldSavePlace(lastSavedAtRef.current, Date.now())) savePlace();
              listen.onTimeUpdate({ currentTarget: el } as unknown as Parameters<typeof listen.onTimeUpdate>[0]);
            },
            meta: (el) => {
              const d = el.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            },
            error: () => {
              if (!wantsPlayRef.current || internalPauseRef.current || !audioRef.current?.getAttribute("src")) return;
              recoverRef.current();
            },
          };
          return null;
        })()}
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
          onPlaying={() => {
            window.clearTimeout(bufferTimerRef.current);
            bufferTimerRef.current = undefined;
            if (statusRef.current === "buffering") setStatus("ok");
          }}
          onWaiting={() => beginBuffering()}
          onStalled={(e) => {
            if (e.currentTarget.readyState < 3) beginBuffering();
          }}
          onCanPlay={() => {
            window.clearTimeout(bufferTimerRef.current);
            bufferTimerRef.current = undefined;
            if (statusRef.current === "buffering") setStatus("ok");
          }}
          onError={() => {
            if (!wantsPlayRef.current || internalPauseRef.current || !audioRef.current?.getAttribute("src")) return;
            recoverRef.current();
          }}
          onPause={(e) => {
            if (internalPauseRef.current) return;
            wantsPlayRef.current = false;
            cancelRecovery();
            setPauseTime(e.currentTarget.currentTime);
            setPlaying(false);
            setNarrationPlaying("verses", false);
            listen.onPause();
            wakeLock.release();
            saveResume();
          }}
          onEnded={() => {
            wantsPlayRef.current = false;
            cancelRecovery();
            placeRef.current.time = 0;
            placeRef.current.verse = undefined;
            lastHashVerseRef.current = undefined;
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
            noteProgress(e.currentTarget);
            if (!e.currentTarget.paused && shouldSavePlace(lastSavedAtRef.current, Date.now())) savePlace();
            listen.onTimeUpdate(e);
          }}
        />
        {error && <div className="banner error">{error}</div>}
      </div>
      <ReaderPlayBar
        title={`${book} ${chapter}`}
        verse={resumeVerse}
        startLabel={
          resumeVerse !== undefined || (!playing && barStarted) || offerSavedPlace || status === "failed"
            ? formatResumeTime(
                status === "failed"
                  ? placeRef.current.time
                  : !playing && barStarted
                    ? pauseTime
                    : offerSavedPlace && savedPlace
                      ? savedPlace.time
                      : resumeVerse !== undefined
                        ? (verseStartSeconds(verseTimings, resumeVerse) ?? 0)
                        : 0,
              )
            : undefined
        }
        playing={playing}
        resumable={(!playing && barStarted) || offerSavedPlace}
        resumeVerse={
          offerSavedPlace && savedVerse > 0
            ? savedVerse
            : !playing && barStarted && placeRef.current.verse
              ? placeRef.current.verse
              : undefined
        }
        activeVerse={activeVerse}
        speed={speed}
        status={status}
        retryAttempt={retryAttempt}
        onToggle={() => playFromVerse(resumeVerse)}
        onSpeed={chooseSpeed}
      />
      {/* A verse hash wins: with #vN the bar says "Listen from verse N"; the stored-time bar only shows without a hash. */}
      {here ? <ContinueListeningBar here={here} hidden={playing || status !== "ok" || resumeVerse !== undefined} /> : null}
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
          {...divineLegendFlags(laidOut, `${book} ${chapter}`)}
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
