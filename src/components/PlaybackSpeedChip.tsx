"use client";

import { useEffect, useState } from "react";
import {
  formatPlaybackSpeed,
  nextPlaybackSpeed,
  playbackSpeedLabel,
  readPlaybackSpeed,
  writePlaybackSpeed,
  type PlaybackSpeed,
} from "@/lib/playbackSpeed";

export function usePlaybackSpeed(): [PlaybackSpeed, () => void, (next: PlaybackSpeed) => void] {
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  useEffect(() => {
    setSpeed(readPlaybackSpeed());
  }, []);

  const cycle = () => {
    const next = nextPlaybackSpeed(speed);
    setSpeed(next);
    writePlaybackSpeed(next);
  };

  const choose = (next: PlaybackSpeed) => {
    setSpeed(next);
    writePlaybackSpeed(next);
  };

  return [speed, cycle, choose];
}

export function PlaybackSpeedChip({
  speed,
  onCycle,
}: {
  speed: PlaybackSpeed;
  onCycle: () => void;
}) {
  return (
    <button
      type="button"
      className="playback-speed-chip"
      data-testid="playback-speed"
      onClick={onCycle}
      aria-label={playbackSpeedLabel(speed)}
    >
      {formatPlaybackSpeed(speed)}
    </button>
  );
}
