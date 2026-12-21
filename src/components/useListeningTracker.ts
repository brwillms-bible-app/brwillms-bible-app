"use client";

import { useCallback, useEffect, useRef } from "react";
import type { SyntheticEvent } from "react";
import { recordListening } from "@/lib/listeningProgress";

type AudioEvent = SyntheticEvent<HTMLAudioElement>;

/** Largest gap between timeupdate ticks still counted as listening (a bigger jump is a seek). */
const MAX_TICK_SECONDS = 2;
/** Flush to storage at least this often during long playback. */
const FLUSH_EVERY_SECONDS = 10;
/**
 * Heard through: past this share of the recording counts as listened, even if the listener pauses or
 * leaves during the closing seconds (Barry, Dec 20, 2026: re-listened scenes did not show as Listened).
 */
export const LISTENED_THROUGH_RATIO = 0.95;

export function reachedListenedThrough(el: { currentTime: number; duration: number }): boolean {
  return Number.isFinite(el.duration) && el.duration > 0 && el.currentTime / el.duration >= LISTENED_THROUGH_RATIO;
}

/**
 * Attach to a scene's <audio> element to record narration time in pba.listening.v1.
 * Spread the returned handlers onto the element; compose with any existing handlers.
 */
export function useListeningTracker(sceneId: string | undefined) {
  const last = useRef<number | null>(null);
  const pending = useRef(0);
  /** Furthest share of the recording reached while playing (for the listened-through check on pause/unmount). */
  const reachedEnd = useRef(false);
  const notePosition = (el: HTMLAudioElement) => {
    if (reachedListenedThrough(el)) reachedEnd.current = true;
  };

  const flush = useCallback(
    (completed = false) => {
      if (!sceneId) return;
      const seconds = pending.current;
      pending.current = 0;
      if (seconds > 0 || completed) recordListening(sceneId, seconds, completed);
    },
    [sceneId],
  );

  useEffect(
    () => () => {
      flush(reachedEnd.current);
    },
    [flush],
  );

  const onPlay = useCallback((event: AudioEvent) => {
    last.current = event.currentTarget.currentTime;
  }, []);

  const onTimeUpdate = useCallback(
    (event: AudioEvent) => {
      const el = event.currentTarget;
      notePosition(el);
      if (el.paused) {
        last.current = el.currentTime;
        return;
      }
      const prev = last.current;
      last.current = el.currentTime;
      if (prev === null) return;
      const delta = el.currentTime - prev;
      if (delta > 0 && delta <= MAX_TICK_SECONDS) pending.current += delta;
      if (reachedListenedThrough(el)) flush(true);
      else if (pending.current >= FLUSH_EVERY_SECONDS) flush(false);
    },
    [flush],
  );

  const onPause = useCallback(
    (event?: AudioEvent) => {
      last.current = null;
      const el = event?.currentTarget;
      if (el) notePosition(el);
      flush(reachedEnd.current || Boolean(el && el.ended));
    },
    [flush],
  );

  const onEnded = useCallback(() => {
    last.current = null;
    reachedEnd.current = true;
    flush(true);
  }, [flush]);

  return { onPlay, onTimeUpdate, onPause, onEnded };
}
