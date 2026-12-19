import { bookIntros, type Scene } from "@/lib/content";
import { bookIndexByName, getBookIndex, type BookSceneEntry } from "@/lib/books";

import { isAppPalette, DEFAULT_PALETTE, PALETTE_LABELS, type AppPalette } from "@/lib/paletteKeys";
export { APP_PALETTES, DEFAULT_PALETTE, isAppPalette, PALETTE_LABELS, PALETTE_MOOD_NOTE } from "@/lib/paletteKeys";
export type { AppPalette } from "@/lib/paletteKeys";

const GOSPEL_BOOKS = new Set(["Matthew", "Mark", "Luke", "John"]);

export function paletteForBookName(name: string): AppPalette {
  const book = bookIndexByName(name);
  if (isAppPalette(book?.defaultPalette)) return book.defaultPalette;
  const intro = bookIntros[name] as { palette?: string } | undefined;
  if (isAppPalette(intro?.palette)) return intro.palette;
  if (GOSPEL_BOOKS.has(name)) return "gospels";
  return DEFAULT_PALETTE;
}

export function paletteForBookSlug(slug: string): AppPalette {
  const book = getBookIndex(slug);
  if (isAppPalette(book?.defaultPalette)) return book.defaultPalette;
  if (book) return paletteForBookName(book.name);
  return DEFAULT_PALETTE;
}

/** Resolve the visual key for a scene from data fields, not a hardcoded id list. */
export function paletteForScene(
  scene: Pick<Scene, "id" | "book"> & { palette?: string },
): AppPalette {
  const book = bookIndexByName(scene.book);
  const entry = book?.scenes.find((s) => s.id === scene.id);
  if (isAppPalette(entry?.palette)) return entry.palette;
  if (isAppPalette(scene.palette)) return scene.palette;
  return paletteForBookName(scene.book);
}

export function paletteForBookScene(scene: Pick<BookSceneEntry, "palette"> & { era?: string }): AppPalette {
  if (isAppPalette(scene.palette)) return scene.palette;
  return DEFAULT_PALETTE;
}

/** Where each override palette is used, for the one-line scene caption. */
function paletteUseLine(palette: AppPalette, book: string): string {
  switch (palette) {
    case "night":
      return "for the first day.";
    case "eden":
      return "for the early chapters of Genesis.";
    case "gospels":
      return "for the Gospels.";
    default:
      return "for most of the Old Testament.";
  }
}

/**
 * The quiet line under the back pill, shown ONLY when a scene's palette differs from its book's
 * default (a scene override). Ordinary reading pages return null: no caption. Derived from data,
 * never from a hardcoded scene-id list.
 */
export function sceneOverrideCaption(
  scene: Pick<Scene, "id" | "book"> & { palette?: string },
): string | null {
  const palette = paletteForScene(scene);
  if (palette === paletteForBookName(scene.book)) return null;
  // Night Sky is captioned on Day One only; its other scenes (night, fire, glory) carry no caption.
  if (palette === "night" && scene.book !== "Genesis") return null;
  return `${PALETTE_LABELS[palette]} — ${paletteUseLine(palette, scene.book)}`;
}
