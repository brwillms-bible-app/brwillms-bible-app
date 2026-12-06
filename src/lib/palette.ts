import { bookIntros, type Scene } from "@/lib/content";
import { bookIndexByName, getBookIndex, type BookSceneEntry } from "@/lib/books";

export const APP_PALETTES = ["clay", "night", "eden", "gospels"] as const;
export type AppPalette = (typeof APP_PALETTES)[number];
export const DEFAULT_PALETTE: AppPalette = "clay";

const GOSPEL_BOOKS = new Set(["Matthew", "Mark", "Luke", "John"]);

export function isAppPalette(value: unknown): value is AppPalette {
  return typeof value === "string" && (APP_PALETTES as readonly string[]).includes(value);
}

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

export const PALETTE_LABELS: Record<AppPalette, string> = {
  clay: "Earthy Clay",
  night: "Night Sky",
  eden: "Garden",
  gospels: "Morning Light",
};

/**
 * Settings copy under the Night mode toggle. Four palettes plus Night mode as the reader's own
 * choice; Night mode is a theme layer, not a fifth palette. Exact wording approved by Barry.
 */
export const PALETTE_MOOD_NOTE =
  "The page stays parchment, or Night if you choose it. Accent colors set the mood of the passage — Earthy Clay for most of the Old Testament, Morning Light for the Gospels, and Garden for the early chapters of Genesis. A few scenes use Night Sky.";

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
