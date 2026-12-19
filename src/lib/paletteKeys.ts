/**
 * Palette names and settings copy, with no book data. Layout client components (SetPalette, SettingsMenu)
 * import from here so the shared layout bundle does not carry every book's JSON.
 */
export const APP_PALETTES = ["clay", "night", "eden", "gospels"] as const;
export type AppPalette = (typeof APP_PALETTES)[number];
export const DEFAULT_PALETTE: AppPalette = "clay";

export function isAppPalette(value: unknown): value is AppPalette {
  return typeof value === "string" && (APP_PALETTES as readonly string[]).includes(value);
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
