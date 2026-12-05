"use client";

import { useEffect, useRef, useState } from "react";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { setNarrationPlaying } from "@/lib/speech/narrationActivity";
import { unlockAmbient } from "@/lib/ambientEngine";
import { useAppSettings } from "@/components/useAppSettings";

/**
 * Play/pause for a saved map or journey description.
 * Hidden when no static file is provided so playback never calls ElevenLabs.
 */
export function JourneyListenButton({
  sourceId,
  audioSrc,
  label = "Listen to journey description",
}: {
  sourceId: string;
  audioSrc?: string;
  label?: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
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

  if (!audioSrc || !settings.narration) return null;

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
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
    el.src = audioSrc;
    announceAudioStart("journey");
    const attempt = el.play();
    if (attempt) {
      attempt.catch(() => {
        setError("Could not play the description.");
      });
    }
  };

  return (
    <div className="journey-listen">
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
