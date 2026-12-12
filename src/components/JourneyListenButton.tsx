"use client";

import { useEffect, useRef, useState } from "react";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { setNarrationPlaying } from "@/lib/speech/narrationActivity";
import { unlockAmbient } from "@/lib/ambientEngine";
import { useAppSettings } from "@/components/useAppSettings";
import { useFloatingPlayer } from "@/components/useFloatingPlayer";

/** "Listen to Luke 15" -> "Luke 15", "Listen to map description" -> "Map description". */
function shortLabel(label: string): string {
  const text = label.replace(/^listen to\s+/i, "").trim() || "Narration";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Play/pause for a saved map or journey description.
 * Hidden when no static file is provided so playback never calls ElevenLabs.
 */
export function JourneyListenButton({
  sourceId,
  audioSrc,
  label = "Listen to journey description",
  floatLabel,
}: {
  sourceId: string;
  audioSrc?: string;
  label?: string;
  /** Short name on the floating play/pause control. Defaults to the label without "Listen to". */
  floatLabel?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const settings = useAppSettings();

  useEffect(() => {
    return () => {
      const el = audioRef.current;
      setNarrationPlaying("journey", false);
      if (!el) return;
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, []);

  useEffect(() => onOtherAudioStart("journey", () => audioRef.current?.pause()), []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el || !audioSrc) return;
    if (!el.paused && el.getAttribute("src")) {
      el.pause();
      return;
    }
    setError(null);
    if (settings.ambientSounds) {
      unlockAmbient();
      setNarrationPlaying("journey", true);
    }
    // Set src and play inside the tap handler so iOS Safari allows playback.
    // Always the saved /audio/... file — never /api/speech or ElevenLabs.
    // Paused part-way: carry on from the same spot (setting src again would restart the recording).
    if (el.getAttribute("src") !== audioSrc) el.src = audioSrc;
    announceAudioStart("journey");
    const attempt = el.play();
    if (attempt) {
      attempt.catch(() => {
        setError("Could not play the description.");
      });
    }
  };

  useFloatingPlayer({
    id: `journey:${sourceId}`,
    label: floatLabel ?? shortLabel(label),
    audioRef,
    rootRef,
    onToggle: toggle,
    playing,
  });

  if (!audioSrc || !settings.narration) return null;

  return (
    <div className="journey-listen" ref={rootRef} data-float-anchor={`journey:${sourceId}`}>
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
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => { setPlaying(true); setNarrationPlaying("journey", true); }}
        onPause={() => { setPlaying(false); setNarrationPlaying("journey", false); }}
        onEnded={() => { setPlaying(false); setNarrationPlaying("journey", false); }}
      />
      {error && <div className="banner error">{error}</div>}
    </div>
  );
}
