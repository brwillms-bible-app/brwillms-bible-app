/** Lets verse narration and journey narration pause each other without sharing refs. */
export const AUDIO_START_EVENT = "illustrated-bible:audio-start";

export type AudioSource = "verses" | "journey" | "legend" | "home-hero";

export function announceAudioStart(source: AudioSource): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<AudioSource>(AUDIO_START_EVENT, { detail: source }));
}

export function onOtherAudioStart(self: AudioSource, pause: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<AudioSource>).detail;
    if (detail && detail !== self) pause();
  };
  window.addEventListener(AUDIO_START_EVENT, handler);
  return () => window.removeEventListener(AUDIO_START_EVENT, handler);
}
