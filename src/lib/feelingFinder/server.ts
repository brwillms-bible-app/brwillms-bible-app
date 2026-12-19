import "server-only";
import { findBookScene, getBookIndex } from "@/lib/books";
import { getScene } from "@/lib/content";
import { findSceneAudio } from "@/lib/speech/chapterClip";
import { staticSpeechFile } from "@/lib/speech/audioMap";
import { CRISIS_PASSAGES, FEELING_STATES } from "./states";
import type { SceneBridge } from "./types";

export type { SceneBridge };

export const OPEN_BOOK_SLUGS = ["genesis", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "luke", "john"] as const;

/** Resolve a scene id to its bridge, or undefined if the scene is missing, closed, or has no narration. */
export function sceneBridgeFor(sceneId: string): SceneBridge | undefined {
  const found = findBookScene(sceneId);
  if (!found) return undefined;
  const slug = found.book.slug;
  if (!(OPEN_BOOK_SLUGS as readonly string[]).includes(slug)) return undefined;
  // The book must be open to readers (scoped view exists).
  if (!getBookIndex(slug)?.scenes.some((s) => s.id === sceneId)) return undefined;
  const scene = getScene(sceneId);
  const passage = scene?.passage ?? found.entry.reference;
  const audio = findSceneAudio(passage);
  if (!audio || audio.entry.id.endsWith("-voice-test")) return undefined;
  if (!staticSpeechFile(audio.entry)) return undefined;
  if (slug === "luke" && !audio) return undefined;
  return {
    sceneId,
    title: scene?.title ?? found.entry.title,
    passage,
    bookSlug: slug,
    image: scene?.image || (found.entry as { thumbnail?: string }).thumbnail || undefined,
    href: "/scene/" + sceneId + "?play=1",
  };
}

export interface FeelingFinderData {
  states: Array<(typeof FEELING_STATES)[number] & { bridge: SceneBridge }>;
  crisisPassages: typeof CRISIS_PASSAGES;
  crisisBridge?: SceneBridge;
}

export function buildFeelingFinderData(): FeelingFinderData {
  const states = FEELING_STATES.map((state) => {
    const bridge = sceneBridgeFor(state.sceneId);
    if (!bridge) throw new Error("Feeling state " + state.id + " points at a scene without narration: " + state.sceneId);
    return { ...state, bridge };
  });
  return { states, crisisPassages: CRISIS_PASSAGES, crisisBridge: sceneBridgeFor("lazarus-come-out") };
}
