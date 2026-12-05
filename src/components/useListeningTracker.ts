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
 * Attach to a scene's <audio> element to record narration time in pba.listening.v1.
 * Spread the returned handlers onto the element; compose with any existing handlers.
 */
export function useListeningTracker(sceneId: string | undefined) {
  const last = useRef<number | null>(null);
  const pending = useRef(0);

  const flush = useCallback(
    (completed = false) => {
      if (!sceneId) return;
      const seconds = pending.current;
      pending.current = 0;
      if (seconds > 0 || completed) recordListening(sceneId, seconds, completed);
    },
    [sceneId],
  );

  useEffect(() => () => flush(false), [flush]);

  const onPlay = useCallback((event: AudioEvent) => {
    last.current = event.currentTarget.currentTime;
  }, []);

  const onTimeUpdate = useCallback(
    (event: AudioEvent) => {
      const el = event.currentTarget;
      if (el.paused) {
        last.current = el.currentTime;
        return;
      }
      const prev = last.current;
      last.current = el.currentTime;
      if (prev === null) return;
      const delta = el.currentTime - prev;
      if (delta > 0 && delta <= MAX_TICK_SECONDS) pending.current += delta;
      if (pending.current >= FLUSH_EVERY_SECONDS) flush(false);
    },
    [flush],
  );

  const onPause = useCallback(() => {
    last.current = null;
    flush(false);
  }, [flush]);

  const onEnded = useCallback(() => {
    last.current = null;
    flush(true);
  }, [flush]);

  return { onPlay, onTimeUpdate, onPause, onEnded };
}
