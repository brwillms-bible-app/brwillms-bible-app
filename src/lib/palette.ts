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
