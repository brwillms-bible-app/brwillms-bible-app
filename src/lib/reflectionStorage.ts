"use client";

import {
  isReflectionSceneId,
  parseSavedReflection,
  reflectionStorageKey,
  type SavedReflection,
} from "@/lib/reflections";
import { REFLECTION_KEY_PREFIX } from "@/lib/reflections";

export function readReflection(sceneId: string): SavedReflection | null {
  if (typeof window === "undefined" || !isReflectionSceneId(sceneId)) return null;
  try {
    const raw = window.localStorage.getItem(reflectionStorageKey(sceneId));
    if (!raw) return null;
    return parseSavedReflection(sceneId, JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeReflection(sceneId: string, text: string): SavedReflection | null {
  if (typeof window === "undefined" || !isReflectionSceneId(sceneId)) return null;
  const trimmed = text.trim();
  if (!trimmed) {
    clearReflection(sceneId);
    return null;
  }
  const saved: SavedReflection = { sceneId, text: trimmed, updatedAt: Date.now() };
  try {
    window.localStorage.setItem(reflectionStorageKey(sceneId), JSON.stringify({ text: saved.text, updatedAt: saved.updatedAt }));
  } catch {
    /* Private mode or a full store should not break reading. */
  }
  return saved;
}

export function clearReflection(sceneId: string): void {
  if (typeof window === "undefined" || !isReflectionSceneId(sceneId)) return;
  try {
    window.localStorage.removeItem(reflectionStorageKey(sceneId));
  } catch {
    /* Ignore storage errors. */
  }
}

export function readAllReflections(): SavedReflection[] {
  if (typeof window === "undefined") return [];
  const found: SavedReflection[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(REFLECTION_KEY_PREFIX)) continue;
      const sceneId = key.slice(REFLECTION_KEY_PREFIX.length);
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = parseSavedReflection(sceneId, JSON.parse(raw));
      if (parsed) found.push(parsed);
    }
  } catch {
    return found;
  }
  return found.sort((a, b) => b.updatedAt - a.updatedAt);
}
