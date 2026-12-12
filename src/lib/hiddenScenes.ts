/**
 * Scenes hidden from every menu and navigation path (Barry, Dec 12, 2026).
 *
 * shepherds-angels (Luke 2:8-14) repeats verses of "The Birth of Jesus" (luke-nativity, Luke 2:1-21), and
 * word-was-god (John 1:1-5) repeats verses of "The Word Became Flesh" (the-word-became-flesh, John 1:1-18).
 * Listing either would break the unique-scene rule.
 *
 * Their scene pages still load by direct URL (content and art are kept), and their own Previous/Next stay
 * in-book. Every list, plan, shelf, chapter listing, person scene list, album listing and resume target
 * filters through this one list, and no other scene's Previous/Next may point at them.
 */
export const HIDDEN_SCENE_IDS = ["word-was-god", "shepherds-angels"] as const;

const HIDDEN = new Set<string>(HIDDEN_SCENE_IDS);

export function isHiddenSceneId(id: string | null | undefined): boolean {
  return typeof id === "string" && HIDDEN.has(id);
}

/** Drop hidden scenes from a list of scene-like entries. */
export function withoutHiddenScenes<T extends { id: string }>(items: readonly T[]): T[] {
  return items.filter((item) => !isHiddenSceneId(item.id));
}

/** Drop hidden scene ids from a list of ids. */
export function withoutHiddenSceneIds(ids: readonly string[]): string[] {
  return ids.filter((id) => !isHiddenSceneId(id));
}
