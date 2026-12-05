export const SETTINGS_STORAGE_KEY = "pba.settings.v1";
export const SETTINGS_EVENT = "pba:settings";

export const TRANSLATION_IDS = ["esv", "kjv", "bsb", "web", "asv"] as const;
export type TranslationId = (typeof TRANSLATION_IDS)[number];

export const TEXT_SIZES = ["s", "m", "l"] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export interface AppSettings {
  translation: TranslationId;
  textSize: TextSize;
  narration: boolean;
  ambientSounds: boolean;
  nightMode: boolean;
  showVerseOfTheDay: boolean;
  keepScreenOnWhileListening: boolean;
}

/** Default matches current app behavior: official bundled BSB, medium type, narration on, clay/day theme. */
export const DEFAULT_SETTINGS: AppSettings = {
  translation: "bsb",
  textSize: "m",
  narration: true,
  ambientSounds: true,
  nightMode: false,
  showVerseOfTheDay: true,
  keepScreenOnWhileListening: true,
};

/** The in-code default scripture source (SCRIPTURE_PROVIDER falls back to this). */
export const CURRENT_TRANSLATION_ID: TranslationId = "bsb";

export const TRANSLATION_OPTIONS: readonly {
  id: TranslationId;
  label: string;
  short: string;
  license: string;
  available: boolean;
}[] = [
  { id: "esv", label: "English Standard Version", short: "ESV", license: "licensed, via API", available: false },
  { id: "kjv", label: "King James Version", short: "KJV", license: "public domain", available: false },
  { id: "bsb", label: "Berean Standard Bible", short: "BSB", license: "public domain", available: true },
  { id: "web", label: "World English Bible", short: "WEB", license: "public domain", available: false },
  { id: "asv", label: "American Standard Version", short: "ASV", license: "public domain", available: false },
];

export function isLiveTranslation(id: unknown): id is TranslationId {
  return TRANSLATION_OPTIONS.some((option) => option.id === id && option.available);
}

export function isTranslationId(value: unknown): value is TranslationId {
  return typeof value === "string" && (TRANSLATION_IDS as readonly string[]).includes(value);
}

export function isTextSize(value: unknown): value is TextSize {
  return typeof value === "string" && (TEXT_SIZES as readonly string[]).includes(value);
}

export function parseAppSettings(raw: unknown): AppSettings {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    translation: isLiveTranslation(input.translation) ? input.translation : DEFAULT_SETTINGS.translation,
    textSize: isTextSize(input.textSize) ? input.textSize : DEFAULT_SETTINGS.textSize,
    narration: typeof input.narration === "boolean" ? input.narration : DEFAULT_SETTINGS.narration,
    ambientSounds: typeof input.ambientSounds === "boolean" ? input.ambientSounds : DEFAULT_SETTINGS.ambientSounds,
    nightMode: typeof input.nightMode === "boolean" ? input.nightMode : DEFAULT_SETTINGS.nightMode,
    showVerseOfTheDay:
      typeof input.showVerseOfTheDay === "boolean" ? input.showVerseOfTheDay : DEFAULT_SETTINGS.showVerseOfTheDay,
    keepScreenOnWhileListening:
      typeof input.keepScreenOnWhileListening === "boolean"
        ? input.keepScreenOnWhileListening
        : DEFAULT_SETTINGS.keepScreenOnWhileListening,
  };
}

export function readAppSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const stored = JSON.parse(raw);
    const parsed = parseAppSettings(stored);
    // If a not-yet-live translation was saved, persist the BSB fallback.
    if (stored && stored.translation !== parsed.translation) {
      try {
        window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ...stored, ...parsed }));
      } catch {
        /* Private mode or a full store should not break the page. */
      }
    }
    return parsed;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function writeAppSettings(patch: Partial<AppSettings>): AppSettings {
  const next = parseAppSettings({ ...readAppSettings(), ...patch });
  if (typeof window === "undefined") return next;
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {
    /* Private mode or a full store should not break the page. */
  }
  applySettingsToDocument(next);
  return next;
}

export function applySettingsToDocument(settings: AppSettings): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (settings.nightMode) root.setAttribute("data-theme", "night");
  else root.removeAttribute("data-theme");
  root.setAttribute("data-scripture-size", settings.textSize);
}

/** Runs before paint so night mode and type size do not flash the day theme. */
export const SETTINGS_BOOT_SCRIPT = `(function(){try{var r=localStorage.getItem("pba.settings.v1");if(!r)return;var s=JSON.parse(r);var el=document.documentElement;if(s&&s.nightMode===true)el.setAttribute("data-theme","night");var z=s&&s.textSize;if(z==="s"||z==="m"||z==="l")el.setAttribute("data-scripture-size",z);}catch(e){}})();`;
