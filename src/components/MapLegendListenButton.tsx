"use client";

import { useEffect, useRef, useState } from "react";
import { announceAudioStart, onOtherAudioStart } from "@/lib/speech/audioExclusive";
import { mapLegendSpeechSupported, pickEnglishVoice } from "@/lib/mapLegendSpeech";

/**
 * Small speaker control that reads a map legend aloud with the Web Speech API.
 * Hidden when speechSynthesis is unavailable. Does not call a cloud voice API or generate audio files.
 */
export function MapLegendListenButton({
  text,
  enabled = true,
}: {
  text: string;
  /** When false (empty script), hide the button. */
  enabled?: boolean;
}) {
  const [supported, setSupported] = useState(false);
  const [playing, setPlaying] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    setSupported(mapLegendSpeechSupported());
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  useEffect(() => onOtherAudioStart("legend", () => stopSpeech()), []);

  const stopSpeech = () => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setPlaying(false);
      utteranceRef.current = null;
      return;
    }
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setPlaying(false);
  };

  if (!supported || !enabled || !text.trim()) return null;

  const toggle = () => {
    if (!window.speechSynthesis) return;
    if (playing) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1;
    const voices = window.speechSynthesis.getVoices();
    const voice = pickEnglishVoice(voices);
    if (voice) utterance.voice = voice as SpeechSynthesisVoice;
    utterance.onend = () => {
      utteranceRef.current = null;
      setPlaying(false);
    };
    utterance.onerror = () => {
      utteranceRef.current = null;
      setPlaying(false);
    };
    utteranceRef.current = utterance;
    announceAudioStart("legend");
    // Speak inside the tap handler so browsers allow playback.
    window.speechSynthesis.speak(utterance);
    setPlaying(true);
  };

  return (
    <button
      type="button"
      className="map-legend-listen"
      onClick={toggle}
      aria-label="Listen to map legend"
      aria-pressed={playing}
      data-testid="map-legend-listen"
      data-playing={playing ? "true" : "false"}
    >
      <span className="map-legend-listen-icon" aria-hidden="true">
        {playing ? (
          <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
            <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
            <path
              fill="currentColor"
              d="M4 9v6h3.2L12 19.2V4.8L7.2 9H4zm11.5 3c0-1.8-1-3.3-2.5-4.1v8.2c1.5-.8 2.5-2.3 2.5-4.1zm2.5 0c0 2.9-1.6 5.4-4 6.7v2.1c3.4-1.4 5.8-4.8 5.8-8.8S17.4 5.6 14 4.2v2.1c2.4 1.3 4 3.8 4 6.7z"
            />
          </svg>
        )}
      </span>
      <span className="sr-only">{playing ? "Stop" : "Play"}</span>
    </button>
  );
}
