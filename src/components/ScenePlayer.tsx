"use client";

import { artSrcSet } from "@/lib/artSrcSet";
import Link from "next/link";
import { SceneArtComing } from "@/components/scene/SceneArtComing";
import { DivineSpeechLegend } from "@/components/scripture/JesusMark";
import { divineLegendFlags } from "@/lib/speech/jesusMark";
import React, { useEffect, useRef, useState } from "react";
import { EsvNotice } from "./EsvNotice";
import { RouteMapCard } from "./RouteMapCard";
import { PlanReadingEnd } from "@/components/plans/PlanReadingEnd";
import { useReadingPlan } from "@/components/plans/useReadingPlan";
import { activePlanFromState, findDayForLocation } from "@/lib/readingPlans";
import { SyncedSpeechPassage } from "./SyncedSpeechPassage";
import type { MapRoute, Objective } from "@/lib/content";
import type { PassageResult, ProviderInfo } from "@/lib/scripture/types";
import {
  activeVerseNumber,
  estimateTimingsByCharacters,
  layoutVersesWithSegments,
  layoutVersesWithSpeakerMarks,
  verseTimingsFromLayout,
  scaleTimings,
  type SegmentTiming,
} from "@/lib/speech/sync";
import type { SpeechSegment } from "@/lib/speech/segments";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { setNarrationPlaying } from "@/lib/speech/narrationActivity";
import { ambientTypeForScene, AMBIENT_TYPE_LABEL } from "@/lib/ambient";
import { pauseAmbient, unlockAmbient } from "@/lib/ambientEngine";
import { useAmbientBed } from "@/components/useAmbientBed";
import { useAppSettings } from "@/components/useAppSettings";
import { useListeningTracker } from "@/components/useListeningTracker";
import { useScreenWakeLock } from "@/components/useScreenWakeLock";
import { ImageLightbox } from "@/components/ImageLightbox";
import { PlaybackSpeedChip, usePlaybackSpeed } from "@/components/PlaybackSpeedChip";
import { ContinueListeningBar } from "@/components/ContinueListeningBar";
import { useFloatingPlayer } from "@/components/useFloatingPlayer";
import { LISTEN_RESUME_PLAY_EVENT, clearListenResume, saveListenResume, shouldSaveResume } from "@/lib/listenResume";

type State =
  | { status: "idle" | "loading" }
  | { status: "ok"; data: PassageResult & { provider: ProviderInfo } }
  | { status: "not_configured"; message: string }
  | { status: "error"; message: string };

interface SpeechManifest {
  reference: string;
  passage: string;
  segments: SpeechSegment[];
  timings?: SegmentTiming[];
  timingSource: "measured" | "none";
}

interface Props {
  passage: string;
  /** Omitted for text-only scenes with no painting yet: a coded "Art coming" placeholder fills the slot. */
  image?: string;
  /** Text-only book: no narration audio exists, so the Listen control is replaced by a quiet note. */
  textOnly?: boolean;
  /** No recording exists for this scene and none is promised: render no Listen control and no audio placeholder. */
  noListen?: boolean;
  title: string;
  duration: number;
  provider: ProviderInfo;
  objective?: Objective;
  route?: MapRoute;
  /** Mapped BSB audio reference, if any. Omit for ESV (ESV audio stays on the live proxy). */
  speechRef?: string;
  /** Speakers whose dialogue is rendered in red-letter style on this scene only. */
  redLetterSpeakers?: readonly string[];
  /** Static BSB speech segments (from audio.json). Used to style speaker lines before Start. */
  speechSegments?: SpeechSegment[];
  /** maps.json route key, when this scene has a journey description. */
  mapRouteId?: string;
  /** Public /audio/... path for a saved recording. When set, Start must not call /api/speech. */
  speechFile?: string;
  /** When a scene uses a longer chapter recording, play only this fraction of the file. */
  speechClip?: {
    startRatio: number;
    endRatio: number;
    segmentRatios: Array<{ start: number; end: number }>;
  };
  /** Public /audio/... path for a saved journey description, if any. */
  journeyFile?: string;
  /** When set, ending audio or reaching the last verse hints that the scene may be finished. */
  sceneId?: string;
  /** BSB (or other) verses to show immediately, so the passage appears once under the picture. */
  initialVerses?: { number: number; text: string }[];
  /** When the scene is only part of its chapter, continue into the rest or the next chapter. */
  continueChapter?: { href: string; label: string; kind?: "read-the-rest" | "chapter-end"; finishedLabel?: string };
  /** Mid-chapter rest href (with verse anchor), for plan end-of-scene wiring. */
  fullChapterHref?: string;
  /** True when this scene already ends on the chapter's last verse. */
  sceneEndsChapter?: boolean;
  bookName?: string;
  /** Book slug, so map pins only list this book's scenes. */
  bookSlug: string;
  chapter?: number;
  /** Shown right under the art (scene synopsis). */
  intro?: React.ReactNode;
  /** Shown right after the reading ("Why it matters", recap). */
  afterReading?: React.ReactNode;
  /** Additional scene sections (placed in tabs on wide screens, kept in flow on phone/tablet). */
  visualSlot?: React.ReactNode;
  completionSlot?: React.ReactNode;
  quizSlot?: React.ReactNode;
  mapSlot?: React.ReactNode;
  bsbNotesSlot?: React.ReactNode;
  endOfBookSlot?: React.ReactNode;
}

/**
 * Click-to-start scene. Our local artwork shows immediately; clicking fires ONE call to the
 * server-side proxy (/api/passage), which returns the verses + audio info from the active provider.
 * The response lives only in component state (memory) for this scene — never in any browser
 * storage (web storage, databases, cache storage) or a worker cache.
 */
export function ScenePlayer({
  passage,
  image,
  textOnly = false,
  noListen = false,
  title,
  duration,
  provider,
  objective,
  route,
  speechRef: mappedSpeechRef,
  redLetterSpeakers,
  speechSegments,
  mapRouteId,
  speechFile,
  speechClip,
  journeyFile,
  sceneId,
  initialVerses,
  continueChapter,
  fullChapterHref,
  sceneEndsChapter,
  bookName,
  bookSlug,
  chapter,
  intro,
  afterReading,
  visualSlot,
  completionSlot,
  quizSlot,
  mapSlot,
  bsbNotesSlot,
  endOfBookSlot,
}: Props) {
  const [state, setState] = useState<State>({ status: "idle" });
  const [wideTab, setWideTab] = useState<"scripture" | "notes" | "map" | "quiz">("scripture");
  const [playing, setPlaying] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [speechVerses, setSpeechVerses] = useState<{ number: number; text: string }[] | null>(null);
  const [speechManifest, setSpeechManifest] = useState<SpeechManifest | null>(null);
  const [activeVerse, setActiveVerse] = useState(-1);
  const audioRef = useRef<HTMLAudioElement>(null);
  const speechRef = useRef<HTMLAudioElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const speech = Boolean(speechFile || mappedSpeechRef);
  const ctrlRef = useRef<AbortController | null>(null);
  const beginSceneLock = useRef(false);
  const settings = useAppSettings();
  const plan = useReadingPlan();
  const planOwnsContinue = Boolean(
    continueChapter &&
      continueChapter.kind !== "chapter-end" &&
      sceneId &&
      plan.ready &&
      (() => {
        const active = activePlanFromState(plan.state);
        if (!active) return false;
        const found = findDayForLocation(active, { sceneId, book: bookName, chapter });
        return Boolean(found && found.passages.every((item) => !item.sceneId));
      })(),
  );
  const allowReadAlong = settings.translation === "bsb";
  const ambientType = ambientTypeForScene(sceneId);
  const { unlocked: ambientUnlocked } = useAmbientBed(ambientType, settings.ambientSounds);
  // Narration time for the home dashboard (pba.listening.v1). One tracker per <audio> element.
  const passageListen = useListeningTracker(sceneId);
  const speechListen = useListeningTracker(sceneId);
  const [speechPlaying, setSpeechPlaying] = useState(false);
  const wakeLock = useScreenWakeLock(settings.keepScreenOnWhileListening, playing || speechPlaying);
  const [speed, cycleSpeed] = usePlaybackSpeed();
  const [expandedArt, setExpandedArt] = useState(false);

  useEffect(() => {
    if (speechRef.current) speechRef.current.playbackRate = speed;
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, speech, state]);

  const hintFinished = () => {
    if (!sceneId || typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("pba:scene-may-finish", { detail: { sceneId } }));
  };
  useEffect(() => () => {
    ctrlRef.current?.abort();
    setNarrationPlaying("verses", false);
    setNarrationPlaying("passage", false);
  }, []);
  useEffect(() => onOtherAudioStart("verses", () => speechRef.current?.pause()), []);

  const hasNarration = Boolean(settings.narration && (speechFile || mappedSpeechRef));
  /** No Listen control on this page (text-only book, or a Luke 13-24 scene): never tell the reader to tap Listen. */
  const listenHidden = (noListen || textOnly) && !hasNarration;

  const start = async () => {
    if (state.status === "loading") return;
    const speechEl = speechRef.current;
    // After the first start, this same control pauses and resumes without resetting the file.
    const speechReady = Boolean(hasNarration && speechEl && (speechPlaying || speechEl.currentTime > 0 || (!speechEl.paused && speechEl.currentSrc)));
    if (speechReady && speechEl) {
      if (!speechEl.paused && !speechEl.ended) {
        speechEl.pause();
        return;
      }
      if (!speechEl.ended) {
        if (settings.ambientSounds) unlockAmbient();
        void speechEl.play();
        wakeLock.acquire();
        return;
      }
    }
    if (!hasNarration && state.status !== "idle" && settings.ambientSounds) {
      if (ambientUnlocked) {
        pauseAmbient();
        return;
      }
      unlockAmbient();
      return;
    }
    // Start the atmosphere and the narration in this same tap, before any await,
    // so iOS Safari still treats both play() calls as a user gesture.
    if (settings.ambientSounds) unlockAmbient();
    if (hasNarration) playSpeech();
    await beginScene();
  };

  const beginScene = async () => {
    if (beginSceneLock.current) return;
    if (state.status === "loading" || state.status === "ok") return;
    beginSceneLock.current = true;
    ctrlRef.current?.abort();
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    setState({ status: "loading" });
    try {
      const r = await fetch(`/api/passage?ref=${encodeURIComponent(passage)}&translation=${encodeURIComponent(settings.translation)}`, { cache: "no-store", signal: ctrl.signal });
      const body = await r.json();
      if (r.status === 503 && body.error === "not_configured") return setState({ status: "not_configured", message: body.message });
      if (!r.ok) return setState({ status: "error", message: body.message ?? "Something went wrong." });
      setState({ status: "ok", data: body });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setState({ status: "error", message: "Could not load the passage." });
    } finally {
      beginSceneLock.current = false;
    }
  };

  const data = state.status === "ok" ? state.data : undefined;
  const isEsv = (data?.provider.id ?? (settings.translation === "esv" ? "esv" : provider.id)) === "esv";
  const verses = data?.verses ?? speechVerses ?? initialVerses;


  const loadSpeechFollow = (ref: string) => {
    void fetch(`/api/speech/manifest?ref=${encodeURIComponent(ref)}`)
      .then(async (r) => {
        if (!r.ok) return;
        const body = (await r.json()) as SpeechManifest;
        if (!Array.isArray(body.segments)) return;
        setSpeechManifest(body);
      })
      .catch(() => {
        /* Audio can still play without a manifest. */
      });
    if (!verses) {
      void fetch(`/api/passage?ref=${encodeURIComponent(passage)}&translation=${encodeURIComponent(settings.translation)}`, { cache: "no-store" })
        .then(async (r) => {
          if (!r.ok) return;
          const body = await r.json();
          if (Array.isArray(body.verses) && body.verses.length) setSpeechVerses(body.verses);
        })
        .catch(() => {
          /* Playback continues even if the passage request fails. */
        });
    }
  };

  const playSpeech = () => {
    const el = speechRef.current;
    if (!el || (!speechFile && !mappedSpeechRef)) return;
    setSpeechError(null);
    if (settings.ambientSounds) {
      unlockAmbient();
      setNarrationPlaying("verses", true);
    }
    // Set src and play inside the tap handler so iOS Safari (which blocks autoplay) allows playback.
    // A saved file is played directly — never through /api/speech.
    el.src = speechFile ?? `/api/speech?ref=${encodeURIComponent(mappedSpeechRef!)}`;
    const applyClipStart = () => {
      if (!speechClip || !Number.isFinite(el.duration) || el.duration <= 0) return;
      const start = speechClip.startRatio * el.duration;
      if (el.currentTime < start - 0.05) el.currentTime = start;
    };
    el.addEventListener("loadedmetadata", applyClipStart, { once: true });
    if (el.readyState >= 1) applyClipStart();
    // play() must stay in this tap handler so iOS Safari allows playback.
    const attempt = el.play();
    wakeLock.acquire();
    if (attempt) {
      attempt.catch(async () => {
        if (speechFile) {
          setSpeechError("Could not play audio.");
          wakeLock.release();
          return;
        }
        try {
          const res = await fetch(`/api/speech?ref=${encodeURIComponent(mappedSpeechRef!)}`, { cache: "no-store" });
          if (!res.ok) {
            const body = await res.json().catch(() => null);
            setSpeechError(typeof body?.message === "string" ? body.message : "Could not play audio.");
            wakeLock.release();
          }
        } catch {
          setSpeechError("Could not play audio.");
          wakeLock.release();
        }
      });
    }
    announceAudioStart("verses");
    // Load passage + timings after play() has been called; do not await before play.
    if (mappedSpeechRef) loadSpeechFollow(mappedSpeechRef);
    void beginScene();
  };

  // Floating play/pause once the Listen button and audio bar have scrolled away. Same audio element, same toggle.
  useFloatingPlayer({
    id: "scene",
    label: title,
    audioRef: speechRef,
    rootRef: playerRef,
    onToggle: () => void start(),
    playing: speechPlaying,
    clip: speechClip,
  });
  useFloatingPlayer({
    id: "scene-passage",
    label: title,
    audioRef,
    rootRef: playerRef,
    onToggle: () => {
      const el = audioRef.current;
      if (!el) return;
      if (el.paused) void el.play();
      else el.pause();
    },
    playing,
  });

  const resumeHrefHere = sceneId ? `/scene/${sceneId}` : undefined;
  const clipEndSec = (el: HTMLAudioElement) =>
    speechClip && Number.isFinite(el.duration) && el.duration > 0 ? speechClip.endRatio * el.duration : undefined;
  const saveResumePoint = () => {
    const el = speechRef.current;
    if (!el || !resumeHrefHere) return;
    if (shouldSaveResume(el.currentTime, el.duration, clipEndSec(el))) {
      saveListenResume({ href: resumeHrefHere, label: title, time: el.currentTime });
    }
  };
  const saveResumeRef = useRef(saveResumePoint);
  saveResumeRef.current = saveResumePoint;
  useEffect(() => {
    // Leaving mid-listen (navigation, closing the tab) keeps the spot.
    const onHide = () => {
      const el = speechRef.current;
      if (el && !el.paused) saveResumeRef.current();
    };
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      onHide();
    };
  }, []);
  useEffect(() => {
    const onResume = (event: Event) => {
      const time = (event as CustomEvent<{ time?: number }>).detail?.time;
      const el = speechRef.current;
      if (!el || typeof time !== "number") return;
      const seek = () => {
        el.currentTime = time;
      };
      if (!el.currentSrc) {
        playSpeech();
        el.addEventListener("loadedmetadata", seek, { once: true });
        if (el.readyState >= 1) seek();
      } else {
        seek();
        void el.play();
      }
    };
    window.addEventListener(LISTEN_RESUME_PLAY_EVENT, onResume);
    return () => window.removeEventListener(LISTEN_RESUME_PLAY_EVENT, onResume);
  });

  const segments = speechManifest?.segments ?? speechSegments;
  const officialLayout =
    initialVerses && speechSegments?.length
      ? layoutVersesWithSegments(initialVerses, speechSegments)
      : undefined;
  const laidOut =
    verses && segments?.length
      ? layoutVersesWithSpeakerMarks(verses, segments, officialLayout)
      : undefined;
  const showSpeakerPassage = Boolean(laidOut && (allowReadAlong || redLetterSpeakers?.length));

  const segmentTimingsForHighlight = (() => {
    const el = speechRef.current;
    const durationSec = el && Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
    const source = speechManifest;
    if (speechClip && durationSec && speechClip.segmentRatios.length) {
      return speechClip.segmentRatios.map((r) => ({
        start: r.start * durationSec,
        duration: Math.max(0, (r.end - r.start) * durationSec),
      }));
    }
    if (source?.timings && source.timings.length === (source.segments?.length ?? 0)) {
      return durationSec ? scaleTimings(source.timings, durationSec) : source.timings;
    }
    if (source?.segments?.length && durationSec) {
      return estimateTimingsByCharacters(
        source.segments.map((s) => s.text),
        durationSec,
      );
    }
    return [];
  })();

  const verseTimings =
    laidOut && segmentTimingsForHighlight.length
      ? verseTimingsFromLayout(laidOut, segmentTimingsForHighlight)
      : [];

  const syncFromAudio = () => {
    const el = speechRef.current;
    if (!el) return;
    if (speechClip && Number.isFinite(el.duration) && el.duration > 0) {
      const end = speechClip.endRatio * el.duration;
      if (el.currentTime >= end - 0.05) {
        if (!el.paused) {
          el.pause();
          el.currentTime = end;
          if (sceneId) clearListenResume(`/scene/${sceneId}`);
          setSpeechPlaying(false);
          setNarrationPlaying("verses", false);
          hintFinished();
          if (sceneId) window.dispatchEvent(new CustomEvent("pba:scene-audio-ended", { detail: { sceneId } }));
          wakeLock.release();
        }
        const last = verseTimings[verseTimings.length - 1];
        if (last) setActiveVerse(last.number);
        return;
      }
    }
    if (!verseTimings.length) return;
    const verse = activeVerseNumber(verseTimings, el.currentTime);
    setActiveVerse(verse);
  };

  useEffect(() => {
    if (!verseTimings.length) return;
    const el = speechRef.current;
    if (!el || (el.paused && el.currentTime === 0)) return;
    setActiveVerse(activeVerseNumber(verseTimings, el.currentTime));
    // Recalculate when the manifest or passage arrives; skip while idle before Play.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speechManifest, verses, segments]);

  const hasNotesTab = Boolean(afterReading || bsbNotesSlot || completionSlot || endOfBookSlot || (data && objective));
  const hasMapTab = Boolean(mapSlot || route || visualSlot);
  const hasQuizTab = Boolean(quizSlot);

  return (
    <div className="player" ref={playerRef}>
      <div className="stage">
        <div className="scene-art-col">
        <div className="art-frame-wrap">
        {/* Nothing is drawn over the painting: the art is a plain picture; controls sit below it. */}
        {image ? (
        <button
          type="button"
          className={`art-frame ${playing || data || speechPlaying ? "playing" : ""}`}
          style={{ ["--dur" as string]: `${duration}s` }}
          onClick={() => setExpandedArt(true)}
          aria-label={`View larger image of ${title}`}
          data-testid="scene-art-open"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} srcSet={artSrcSet(image)} sizes="(max-width: 640px) 100vw, 1280px" decoding="async" alt={`Illustration: ${title}`} />
        </button>
        ) : (
          <div className="art-frame art-frame-static" data-testid="scene-art">
            <SceneArtComing />
          </div>
        )}
        <div className="art-controls" data-testid="art-controls">
          {listenHidden && noListen ? null : listenHidden ? (
            <p className="fineprint scene-text-only-note" data-testid="scene-text-only">Read along below. Narration for this book is coming later.</p>
          ) : (
          <button
            type="button"
            data-float-anchor="scene"
            className="hub-btn primary art-listen"
            onClick={start}
            aria-label={
              state.status === "loading"
                ? `Loading ${title}`
                : speechPlaying || playing
                  ? `Pause: ${title}`
                  : `Listen: ${title} (${passage})`
            }
            aria-pressed={speechPlaying || playing}
            data-testid="scene-start"
          >
            {state.status === "loading" ? "Loading…" : speechPlaying || playing ? "⏸ Pause" : "▶ Listen"}
          </button>
          )}
          {image ? (
          <button
            type="button"
            className="hub-btn art-expand"
            data-testid="art-expand"
            aria-label={`View larger image of ${title}`}
            onClick={() => setExpandedArt(true)}
          >
            View image
          </button>
          ) : null}
        </div>
        {hasNarration && resumeHrefHere ? <ContinueListeningBar here={resumeHrefHere} hidden={speechPlaying} /> : null}
        </div>
        {intro}
        {expandedArt && image ? (
          <ImageLightbox
            src={image}
            alt={`Illustration: ${title}`}
            onClose={() => setExpandedArt(false)}
          />
        ) : null}

        </div>
        <div className="scene-reader-col" data-wide-tab={wideTab}>
          <div className="scene-wide-tabs" role="tablist" aria-label="Scene study panels" data-testid="scene-wide-tabs">
            <button
              type="button"
              role="tab"
              aria-selected={wideTab === "scripture"}
              className={`scene-wide-tab${wideTab === "scripture" ? " is-active" : ""}`}
              onClick={() => setWideTab("scripture")}
              data-testid="scene-tab-scripture"
            >
              Scripture
            </button>
            {hasNotesTab ? (
              <button
                type="button"
                role="tab"
                aria-selected={wideTab === "notes"}
                className={`scene-wide-tab${wideTab === "notes" ? " is-active" : ""}`}
                onClick={() => setWideTab("notes")}
                data-testid="scene-tab-notes"
              >
                Notes &amp; Recap
              </button>
            ) : null}
            {hasMapTab ? (
              <button
                type="button"
                role="tab"
                aria-selected={wideTab === "map"}
                className={`scene-wide-tab${wideTab === "map" ? " is-active" : ""}`}
                onClick={() => setWideTab("map")}
                data-testid="scene-tab-map"
              >
                Map
              </button>
            ) : null}
            {hasQuizTab ? (
              <button
                type="button"
                role="tab"
                aria-selected={wideTab === "quiz"}
                className={`scene-wide-tab${wideTab === "quiz" ? " is-active" : ""}`}
                onClick={() => setWideTab("quiz")}
                data-testid="scene-tab-quiz"
              >
                Quiz
              </button>
            ) : null}
          </div>
          <div className="scripture card" data-testid="scripture">
          <h2 className="sr-only">Reading: {data?.reference ?? passage}</h2>
          {settings.ambientSounds && ambientType && !listenHidden ? (
            <p className="fineprint" data-testid="ambient-status" data-ambient-type={ambientType} data-ambient-unlocked={ambientUnlocked ? "true" : "false"}>
              {ambientUnlocked
                ? `A quiet ${AMBIENT_TYPE_LABEL[ambientType]} atmosphere is playing. It gets softer while the story is read.`
                : `Tap Listen to hear the ${AMBIENT_TYPE_LABEL[ambientType]} atmosphere.`}
            </p>
          ) : null}
          {speech && settings.narration && (
            <div className="speech-controls scene-listen-top" data-testid="speech-controls" data-float-anchor="scene">
              <div className="speech-controls-row">
              <audio
                ref={speechRef}
                controls
                controlsList="nodownload noplaybackrate"
                preload="none"
                onPlay={(e) => { e.currentTarget.playbackRate = speed; setSpeechPlaying(true); setNarrationPlaying("verses", true); speechListen.onPlay(e); wakeLock.acquire(); }}
                onPause={() => { setSpeechPlaying(false); setNarrationPlaying("verses", false); speechListen.onPause(); wakeLock.release(); saveResumePoint(); }}
                onTimeUpdate={(e) => { syncFromAudio(); speechListen.onTimeUpdate(e); }}
                onLoadedMetadata={syncFromAudio}
                onSeeked={syncFromAudio}
                onEnded={() => { setNarrationPlaying("verses", false); speechListen.onEnded(); setSpeechPlaying(false); setActiveVerse(-1); hintFinished(); if (sceneId) window.dispatchEvent(new CustomEvent("pba:scene-audio-ended", { detail: { sceneId } })); wakeLock.release(); if (resumeHrefHere) clearListenResume(resumeHrefHere); }}
                onContextMenu={(e) => e.preventDefault()}
              />
              <PlaybackSpeedChip speed={speed} onCycle={cycleSpeed} />
              </div>
              {speechError && <div className="banner error">{speechError}</div>}
            </div>
          )}
          {data && settings.narration && data.audio.url ? (
            <audio
              ref={audioRef}
              data-float-anchor="scene-passage"
              src={data.audio.url}
              controls
              controlsList="nodownload noplaybackrate"
              preload="metadata"
              onPlay={(e) => { e.currentTarget.playbackRate = speed; setPlaying(true); setNarrationPlaying("passage", true); passageListen.onPlay(e); wakeLock.acquire(); }}
              onPause={() => { setPlaying(false); setNarrationPlaying("passage", false); passageListen.onPause(); wakeLock.release(); }}
              onTimeUpdate={passageListen.onTimeUpdate}
              onEnded={() => { setNarrationPlaying("passage", false); passageListen.onEnded(); setPlaying(false); hintFinished(); wakeLock.release(); }}
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : null}
          {state.status === "idle" && !verses && !listenHidden && (
            <p className="muted">Tap Listen to start the story.</p>
          )}
          {state.status === "loading" && <p className="muted">Loading {passage}…</p>}
          {state.status === "not_configured" && (
            <div className="banner warn">
              <strong>API key not configured.</strong> {state.message}
            </div>
          )}
          {state.status === "error" && <div className="banner error">{state.message}</div>}
          {data?.stub && <span className="pill stub">STUB · {data.provider.name}</span>}
          <div className={showSpeakerPassage ? "scripture-passage-scroll scene-verses-scroll" : "scene-verses-scroll"}>
            {showSpeakerPassage && laidOut ? (
              <SyncedSpeechPassage
                verses={laidOut}
                activeVerse={activeVerse}
                playing={playing || speechPlaying}
                redLetterSpeakers={redLetterSpeakers}
                verseReferencePrefix={bookName && chapter ? `${bookName} ${chapter}` : undefined}
              />
            ) : (
              verses && (
                <ol className="verses">
                  {verses.map((v) => (
                    <li key={v.number} value={v.number}>
                      <sup>{v.number}</sup> {v.text}
                    </li>
                  ))}
                </ol>
              )
            )}
            {verses && redLetterSpeakers && redLetterSpeakers.length > 0 && (
              <DivineSpeechLegend
                {...divineLegendFlags(laidOut, bookName && chapter ? `${bookName} ${chapter}` : undefined)}
              />
            )}
            {data?.passages?.map((p, i) => (
              <div className="passage" key={i}>
                {p}
              </div>
            ))}
            {settings.translation !== "bsb" ? (
              <p className="scripture-narration-note" data-testid="narration-bsb-note">
                Narration reads the BSB
              </p>
            ) : null}
            {continueChapter && !planOwnsContinue && continueChapter.kind === "chapter-end" ? (
              <div className="plan-chapter-forward">
                {continueChapter.finishedLabel ? (
                  <p className="plan-finished-note" data-testid="finished-chapter">
                    {continueChapter.finishedLabel}
                  </p>
                ) : null}
                <Link href={continueChapter.href} className="hub-btn primary" data-testid="scene-chapter-end">
                  {continueChapter.label}
                </Link>
              </div>
            ) : continueChapter && !planOwnsContinue ? (
              <Link href={continueChapter.href} className="hub-btn primary" data-testid="continue-chapter">
                {continueChapter.label}
              </Link>
            ) : null}
            {verses && sceneId ? <PlanReadingEnd sceneId={sceneId} book={bookName} chapter={chapter} chapterHref={fullChapterHref} sceneEndsChapter={sceneEndsChapter} /> : null}
          </div>
          {/* Mandatory Crossway notice whenever the ESV is the active provider. */}
          {isEsv ? (
            <EsvNotice compact />
          ) : (
            data?.provider.attribution && <p className="fineprint">{data.provider.attribution}</p>
          )}
        </div>
        {hasNotesTab ? (
          <div className="scene-pane scene-pane-notes" data-testid="scene-pane-notes">
            {bsbNotesSlot}
            {afterReading}

            {completionSlot}
            {endOfBookSlot}
          </div>
        ) : null}
        {hasQuizTab ? (
          <div className="scene-pane scene-pane-quiz" data-testid="scene-pane-quiz">
            {quizSlot}
          </div>
        ) : null}
        {hasMapTab ? (
          <div className="scene-pane scene-pane-map" data-testid="scene-pane-map">
            {(route || (data && objective)) && (
              <div className={`side-by-side result${route && data && objective ? "" : " one-col"}`}>
                {route && <RouteMapCard route={route} journeyRouteId={mapRouteId} journeyFile={journeyFile} bookSlug={bookSlug} />}
                {data && objective && (
                  <section className="card objective" data-testid="objective">
                    <div className="bulb">💡</div>
                    <div>
                      <h3>{objective.title}</h3>
                      <p>{objective.text}</p>
                    </div>
                  </section>
                )}
              </div>
            )}
            {visualSlot}
            {mapSlot}
          </div>
        ) : null}
        </div>
      </div>
    </div>
  );
}
