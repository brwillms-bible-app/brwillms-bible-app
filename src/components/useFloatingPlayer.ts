"use client";

import { useEffect, useRef, type RefObject } from "react";
import { registerSource, type FloatingSourceState } from "@/lib/speech/floatingPlayer";
import type { ListenStatus } from "@/lib/speech/listenRecovery";

interface Options {
  /** Unique per player on the page. */
  id: string;
  /** Short name shown on the control, e.g. "Luke 15". */
  label: string;
  /** The page's existing <audio> element. The hook only listens to it. */
  audioRef: RefObject<HTMLAudioElement | null>;
  /** Element that is, or contains, the player's own controls; they are the elements marked data-float-anchor="<id>" (nested players have their own id). */
  rootRef: RefObject<HTMLElement | null>;
  /** The player's own play/pause (the same function its own button calls). */
  onToggle: () => void;
  /** Component state for "playing", when it knows better than the element (for example during an automatic retry). */
  playing?: boolean;
  status?: ListenStatus;
  /** Scenes that play only a slice of a longer file. */
  clip?: { startRatio: number; endRatio: number };
}

const EVENTS = ["play", "playing", "pause", "ended", "timeupdate", "loadedmetadata", "durationchange", "seeked", "emptied"] as const;

/**
 * Publishes a page player's state to the floating play/pause control. It adds no audio element and no playback
 * logic: it mirrors the player's own <audio> element and hands the control's taps back to the player's own toggle.
 */
export function useFloatingPlayer(options: Options): void {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const hasPlayedRef = useRef(false);
  const handleRef = useRef<ReturnType<typeof registerSource> | null>(null);
  const attachedRef = useRef<HTMLAudioElement | null>(null);
  const detachRef = useRef<(() => void) | null>(null);

  const read = (): FloatingSourceState => {
    const o = optionsRef.current;
    const el = o.audioRef.current;
    const playing = o.playing ?? Boolean(el && !el.paused && !el.ended);
    return {
      label: o.label,
      playing,
      hasPlayed: hasPlayedRef.current || playing,
      time: el?.currentTime ?? 0,
      duration: el?.duration ?? 0,
      clip: o.clip,
      status: o.status ?? "ok",
    };
  };
  const readRef = useRef(read);
  readRef.current = read;

  // Register once per id.
  useEffect(() => {
    const handle = registerSource({
      id: options.id,
      ...readRef.current(),
      toggle: () => optionsRef.current.onToggle(),
      anchors: () => {
        const root = optionsRef.current.rootRef.current;
        if (!root) return [];
        const selector = `[data-float-anchor="${CSS.escape(options.id)}"]`;
        return [...(root.matches(selector) ? [root] : []), ...Array.from(root.querySelectorAll<HTMLElement>(selector))];
      },
    });
    handleRef.current = handle;
    return () => {
      detachRef.current?.();
      detachRef.current = null;
      attachedRef.current = null;
      handle.unregister();
      handleRef.current = null;
      hasPlayedRef.current = false;
    };
  }, [options.id]);

  // After every render: follow the <audio> element if it appeared or changed, and push the latest props.
  useEffect(() => {
    const el = optionsRef.current.audioRef.current;
    if (el !== attachedRef.current) {
      detachRef.current?.();
      detachRef.current = null;
      attachedRef.current = el;
      if (el) {
        const onEvent = (event: Event) => {
          if (event.type === "play" || event.type === "playing") hasPlayedRef.current = true;
          if (event.type === "ended") hasPlayedRef.current = false;
          // A deliberate unload (leaving the page) clears it; a retry reload while the player still wants to play does not.
          if (event.type === "emptied" && optionsRef.current.playing !== true) hasPlayedRef.current = false;
          handleRef.current?.update(readRef.current());
        };
        for (const name of EVENTS) el.addEventListener(name, onEvent);
        detachRef.current = () => {
          for (const name of EVENTS) el.removeEventListener(name, onEvent);
        };
      }
    }
    handleRef.current?.update(readRef.current());
  });
}
