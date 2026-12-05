/**
 * Shared Web Audio bed for scene atmospheres.
 * Must be unlocked from a user gesture (Start the story, or the settings toggle).
 * Ambient never requests a wake lock and never changes narration playbackRate.
 */

import {
  ambientGain,
  ambientRampSeconds,
  ambientSourceFor,
  type AmbientType,
} from "@/lib/ambient";

export const AMBIENT_ENGINE_EVENT = "pba:ambient-engine";

function emitEngine(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AMBIENT_ENGINE_EVENT));
}

type WebAudioContext = AudioContext & { resume(): Promise<void> };

interface WindowWithWebkit extends Window {
  webkitAudioContext?: typeof AudioContext;
}

let ctx: WebAudioContext | null = null;
let master: GainNode | null = null;
let sourceNode: AudioBufferSourceNode | null = null;
let currentType: AmbientType | null = null;
let enabled = true;
let ducked = false;
let unlocked = false;
let loadToken = 0;
const buffers = new Map<string, AudioBuffer>();

function audioContextConstructor(): typeof AudioContext | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as WindowWithWebkit;
  return window.AudioContext || w.webkitAudioContext;
}

function getContext(): WebAudioContext | null {
  const Ctor = audioContextConstructor();
  if (!Ctor) return null;
  if (!ctx) {
    ctx = new Ctor() as WebAudioContext;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  return ctx;
}

function rampTo(gain: number, seconds: number): void {
  if (!ctx || !master) return;
  const param = master.gain;
  const now = ctx.currentTime;
  const start = Number.isFinite(param.value) ? param.value : 0;
  param.cancelScheduledValues(now);
  param.setValueAtTime(start, now);
  const dur = Math.max(0.04, seconds);
  param.linearRampToValueAtTime(gain, now + dur);
}

function targetGain(): number {
  return unlocked ? ambientGain(enabled && Boolean(currentType), ducked) : 0;
}

function applyGain(): void {
  if (!master) return;
  const to = targetGain();
  const from = master.gain.value;
  rampTo(to, ambientRampSeconds(from, to));
}

function stopSource(): void {
  if (!sourceNode) return;
  try {
    sourceNode.stop();
  } catch {
    /* already stopped */
  }
  try {
    sourceNode.disconnect();
  } catch {
    /* already disconnected */
  }
  sourceNode = null;
}

function startSource(buffer: AudioBuffer): void {
  if (!ctx || !master) return;
  stopSource();
  const node = ctx.createBufferSource();
  node.buffer = buffer;
  node.loop = true;
  // Atmosphere stays in real time even if a later playback-speed chip changes narration rate.
  node.playbackRate.value = 1;
  node.connect(master);
  node.start();
  sourceNode = node;
}

async function loadBuffer(type: AmbientType): Promise<AudioBuffer | null> {
  const audio = getContext();
  if (!audio) return null;
  const src = ambientSourceFor(type).src;
  const cached = buffers.get(src);
  if (cached) return cached;
  const res = await fetch(src, { cache: "force-cache" });
  if (!res.ok) return null;
  const raw = await res.arrayBuffer();
  const buffer = await audio.decodeAudioData(raw.slice(0));
  buffers.set(src, buffer);
  return buffer;
}

async function ensurePlaying(): Promise<void> {
  const audio = getContext();
  if (!audio || !unlocked || !enabled || !currentType) {
    applyGain();
    if (!enabled || !currentType) stopSource();
    return;
  }
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      return;
    }
  }
  const token = ++loadToken;
  const type = currentType;
  try {
    const buffer = await loadBuffer(type);
    if (token !== loadToken) return;
    if (!buffer || currentType !== type || !enabled || !unlocked) return;
    if (!sourceNode) startSource(buffer);
    applyGain();
  } catch {
    /* Decode or network failure should not break the scene. */
  }
}

/**
 * Call from a click/tap handler so iOS Safari allows Web Audio to run.
 * Starts a silent buffer during the gesture, then the real bed can start after fetch.
 */
export function unlockAmbient(): void {
  const audio = getContext();
  if (!audio || !master) return;
  const was = unlocked;
  unlocked = true;
  if (!was) emitEngine();
  void audio.resume();
  try {
    const tick = audio.createBuffer(1, 1, audio.sampleRate);
    const node = audio.createBufferSource();
    node.buffer = tick;
    node.connect(audio.destination);
    node.start();
  } catch {
    /* A failed silent tick should not block resume(). */
  }
  void ensurePlaying();
}

export function setAmbientEnabled(next: boolean): void {
  enabled = next;
  if (!next) {
    applyGain();
    window.setTimeout(() => {
      if (!enabled) stopSource();
    }, 800);
    return;
  }
  void ensurePlaying();
}

export function setAmbientType(type: AmbientType | null): void {
  if (type === currentType) {
    void ensurePlaying();
    return;
  }
  currentType = type;
  stopSource();
  if (!type) {
    applyGain();
    return;
  }
  void ensurePlaying();
}

export function setAmbientDucked(next: boolean): void {
  ducked = next;
  applyGain();
}

export function isAmbientUnlocked(): boolean {
  return unlocked;
}

/** Pause the bed from a user gesture; unlockAmbient() starts it again. */
export function pauseAmbient(): void {
  if (!unlocked) return;
  unlocked = false;
  applyGain();
  emitEngine();
}

export function getAmbientEngineType(): AmbientType | null {
  return currentType;
}

/** Soft-stop when leaving a scene. Keeps the context unlocked for the next scene. */
export function fadeOutAmbient(): void {
  loadToken += 1;
  currentType = null;
  applyGain();
  window.setTimeout(() => {
    if (!currentType) stopSource();
  }, 800);
}
