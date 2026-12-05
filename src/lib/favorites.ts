import { isTranslationId, type TranslationId } from "@/lib/appSettings";

export const FAVORITES_STORAGE_KEY = "pba.favorites.v1";
export const FAVORITES_EVENT = "pba:favorites";

/** A saved verse pointer. Never includes verse text (ESV may not be stored). */
export interface FavoriteVerse {
  ref: string;
  translationId: TranslationId;
  savedAt: number;
}

export function parseFavorites(raw: unknown): FavoriteVerse[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: FavoriteVerse[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.ref !== "string" || !rec.ref.trim()) continue;
    if (!isTranslationId(rec.translationId)) continue;
    const savedAt = typeof rec.savedAt === "number" && Number.isFinite(rec.savedAt) ? rec.savedAt : 0;
    // Only the pointer is kept. Verse wording is never copied, even if a bad record included it.
    const favorite: FavoriteVerse = { ref: rec.ref.trim(), translationId: rec.translationId, savedAt };
    const key = `${favorite.ref}::${favorite.translationId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(favorite);
  }
  return out.sort((a, b) => b.savedAt - a.savedAt || a.ref.localeCompare(b.ref));
}

export function readFavorites(): FavoriteVerse[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    return parseFavorites(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeFavorites(next: FavoriteVerse[]): FavoriteVerse[] {
  const ordered = parseFavorites(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ordered));
      window.dispatchEvent(new Event(FAVORITES_EVENT));
    } catch {
      /* Private mode should not break the page. */
    }
  }
  return ordered;
}

export function isFavorite(ref: string, list: FavoriteVerse[] = readFavorites()): boolean {
  return list.some((item) => item.ref === ref);
}

export function toggleFavorite(ref: string, translationId: TranslationId, at: number = Date.now()): FavoriteVerse[] {
  const current = readFavorites();
  if (current.some((item) => item.ref === ref)) {
    return writeFavorites(current.filter((item) => item.ref !== ref));
  }
  return writeFavorites([{ ref, translationId, savedAt: at }, ...current]);
}

export function removeFavorite(ref: string): FavoriteVerse[] {
  return writeFavorites(readFavorites().filter((item) => item.ref !== ref));
}
