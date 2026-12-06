import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { FAVORITES_STORAGE_KEY, isFavorite, parseFavorites, toggleFavorite } from "@/lib/favorites";
import { FAVORITES_STORAGE_KEY as favoritesKeyFromLib } from "@/lib/favorites";
import { isKeptOnSoftReset, isProgressKey } from "@/lib/resetProgress";

const root = path.resolve(__dirname, "..");

function memoryStorage() {
  const store = new Map<string, string>();
  return {
    get length() { return store.size; },
    key(i: number) { return [...store.keys()][i] ?? null; },
    getItem(key: string) { return store.has(key) ? store.get(key)! : null; },
    setItem(key: string, value: string) { store.set(key, String(value)); },
    removeItem(key: string) { store.delete(key); },
    clear() { store.clear(); },
  };
}

function install() {
  const localStorage = memoryStorage();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage,
    dispatchEvent() { /* no-op */ },
  };
  (globalThis as unknown as { localStorage: unknown }).localStorage = localStorage;
  return localStorage;
}

afterEach(() => {
  delete (globalThis as { window?: unknown }).window;
  delete (globalThis as { localStorage?: unknown }).localStorage;
});

describe("favorite verses", () => {
  it("toggles and persists only the reference, translation id, and saved time — never verse text", () => {
    const store = install();
    expect(FAVORITES_STORAGE_KEY).toBe("pba.favorites.v1");
    expect(favoritesKeyFromLib).toBe("pba.favorites.v1");
    expect(isFavorite("Genesis 1:1")).toBe(false);
    const saved = toggleFavorite("Genesis 1:1", "esv", 100);
    expect(saved).toEqual([{ ref: "Genesis 1:1", translationId: "esv", savedAt: 100 }]);
    expect(isFavorite("Genesis 1:1", saved)).toBe(true);
    const raw = store.getItem(FAVORITES_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(raw).not.toMatch(/In the beginning|created|text":/);
    expect(JSON.parse(raw!)).toEqual([{ ref: "Genesis 1:1", translationId: "esv", savedAt: 100 }]);
    const removed = toggleFavorite("Genesis 1:1", "esv", 200);
    expect(removed).toEqual([]);
    expect(store.getItem(FAVORITES_STORAGE_KEY)).toBe("[]");
  });

  it("lists newest first, drops wording if a bad record included it, and is kept on a soft reset", () => {
    const parsed = parseFavorites([
      { ref: "Genesis 1:1", translationId: "bsb", savedAt: 1, text: "In the beginning God created" },
      { ref: "Genesis 9:13", translationId: "kjv", savedAt: 9 },
    ]);
    expect(parsed.map((item) => item.ref)).toEqual(["Genesis 9:13", "Genesis 1:1"]);
    expect(parsed.every((item) => !("text" in item))).toBe(true);
    expect(isKeptOnSoftReset(FAVORITES_STORAGE_KEY)).toBe(true);
    expect(isProgressKey(FAVORITES_STORAGE_KEY)).toBe(false);
  });

  it("renders a collection section with unfavorite controls and an empty state", () => {
    const src = fs.readFileSync(path.join(root, "src/components/collection/FavoriteVerses.tsx"), "utf8");
    expect(src).toContain("Favorite verses");
    expect(src).toContain("favorite-verses-empty");
    expect(src).toContain("tap the cross to save it here");
    expect(src).toContain("<FavoriteCrossIcon saved");
    expect(src).toContain('aria-pressed="true"');
    expect(src).toContain('aria-label="Remove from favorites"');
    expect(src).toContain("settings.translation");
    expect(src).toContain("removeFavorite");
    expect(src).not.toContain("Unfavorite");
    expect(src).not.toMatch(/♥|♡|❤/);
    const collection = fs.readFileSync(path.join(root, "src/components/collection/CollectionClient.tsx"), "utf8");
    expect(collection).toContain("<FavoriteVerses");
    const votd = fs.readFileSync(path.join(root, "src/components/HomeVerseCard.tsx"), "utf8");
    expect(votd).toContain("Save to favorites");
    expect(votd).toContain('aria-pressed={saved}');
    expect(votd).toContain('aria-label={saved ? "Saved" : "Save to favorites"}');
    expect(votd).toContain("<FavoriteCrossIcon saved={saved}");
    expect(votd).not.toMatch(/♥|♡|❤/);
    expect(votd).not.toContain("votd-heart");
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain(".favorite-btn");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("favorite-cross-fill");
    expect(css).not.toContain(".votd-heart");
  });

  it("uses a rust Latin cross icon that fills when saved and leaves storage unchanged", () => {
    const icon = fs.readFileSync(path.join(root, "src/components/FavoriteCrossIcon.tsx"), "utf8");
    expect(icon).toContain('data-testid="favorite-cross"');
    expect(icon).toContain("favorite-cross-outline");
    expect(icon).toContain("favorite-cross-fill");
    expect(icon).toContain("M7 1.5h2v4.5h5.5v2H9v12.5H7V8H1.5V6H7z");
    expect(icon).toContain('aria-hidden="true"');
    expect(icon).toMatch(/rust/i);
    expect(icon).not.toMatch(/♥|♡|❤/);
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toContain("#a5502e");
    expect(css).toContain("@keyframes favorite-cross-fill");
    expect(css).toContain("prefers-reduced-motion");
    const lib = fs.readFileSync(path.join(root, "src/lib/favorites.ts"), "utf8");
    expect(lib).toContain('FAVORITES_STORAGE_KEY = "pba.favorites.v1"');
  });

  it("keeps the favorite cross always visible at a tappable size, including the empty state, and not hover-only", () => {
    const icon = fs.readFileSync(path.join(root, "src/components/FavoriteCrossIcon.tsx"), "utf8");
    expect(icon).toContain('width="20"');
    expect(icon).toContain('height="28"');
    expect(icon).toContain('strokeWidth="2"');
    const src = fs.readFileSync(path.join(root, "src/components/collection/FavoriteVerses.tsx"), "utf8");
    expect(src).toContain("<FavoriteCrossIcon saved={false}");
    expect(src).toContain("favorite-verses-empty");
    const css = fs.readFileSync(path.join(root, "src/app/globals.css"), "utf8");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("min-width: 44px");
    expect(css).toMatch(/\.favorite-cross \{[\s\S]*?width: 20px;[\s\S]*?height: 28px/);
    expect(css).toContain('html[data-theme="night"] .favorite-btn');
    expect(css).toContain("#e08a68");
    expect(css).toContain("#a5502e");
    const hoverBlocks = [...css.matchAll(/[^{}\n]+:hover[^{]*\{[^}]*\}/g)]
      .map((match) => match[0])
      .filter((block) => /favorite-btn|favorite-cross|votd-favorite/.test(block));
    const hoverHides = hoverBlocks.filter((block) =>
      /display:\s*none|visibility:\s*hidden|opacity:\s*0/.test(block),
    );
    expect(hoverHides).toEqual([]);
    expect(css).toMatch(/\.favorite-cross-fill\s*\{[^}]*opacity:\s*0/);
    expect(css).toMatch(/\.favorite-cross\.is-filled \.favorite-cross-fill\s*\{[^}]*opacity:\s*1/);
  });
});
