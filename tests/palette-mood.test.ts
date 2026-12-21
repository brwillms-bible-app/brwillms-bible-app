import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getRawBookIndex, listBookSlugs, scenesInStoryOrder } from "@/lib/books";
import { getScene, scenes } from "@/lib/content";
import {
  APP_PALETTES,
  PALETTE_MOOD_NOTE,
  paletteForBookName,
  paletteForScene,
  sceneOverrideCaption,
  type AppPalette,
} from "@/lib/palette";

const root = path.resolve(__dirname, "..");
const read = (rel: string) => readFileSync(path.join(root, rel), "utf8");
const css = read("src/app/globals.css");
const fridayCss = read("src/app/friday-fixes.css");

type Tokens = Record<string, string>;

function blockFor(selector: string): Tokens {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`missing block ${selector}`);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  const out: Tokens = {};
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim().replace(/\s*\/\*.*$/, "");
  return out;
}

const HOME_BLOCK = ':root,\nhtml[data-palette="clay"]';
const PALETTE_BLOCKS: Record<AppPalette, string> = {
  clay: HOME_BLOCK,
  night: 'html[data-palette="night"]',
  gospels: 'html[data-palette="gospels"]',
  eden: 'html[data-palette="eden"]',
};
const NIGHT_THEME = 'html[data-theme="night"]';
// Night mode sets base tokens; each palette then keeps its own accents through a Night variant block.
const NIGHT_VARIANTS: Record<AppPalette, string> = {
  clay: 'html[data-theme="night"][data-palette="clay"],\nhtml[data-theme="night"]:not([data-palette])',
  night: 'html[data-theme="night"][data-palette="night"]',
  gospels: 'html[data-theme="night"][data-palette="gospels"]',
  eden: 'html[data-theme="night"][data-palette="eden"]',
};

/** Cascade the way the browser does: :root, then the palette block, then (if on) the Night theme. */
function resolve(palette: AppPalette, theme: "light" | "night"): Tokens {
  const tokens: Tokens = { ...blockFor(HOME_BLOCK) };
  if (palette !== "clay") Object.assign(tokens, blockFor(PALETTE_BLOCKS[palette]));
  if (theme === "night") {
    Object.assign(tokens, blockFor(NIGHT_THEME));
    Object.assign(tokens, blockFor(NIGHT_VARIANTS[palette]));
  }
  return tokens;
}

function lum(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const f = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Tokens that belong to the page, the Scripture and the text: only a theme may set them.
const BASE_TOKENS = [
  "--bg", "--bg-wash", "--ink", "--card", "--muted", "--line", "--border", "--border-strong", "--shadow",
  "--text", "--text-reading", "--text-secondary", "--text-quiet", "--text-soft", "--verse-num",
  "--panel", "--panel-input", "--panel-saved", "--lord", "--highlight", "--objective-bg", "--objective-fg",
  "--footer-rule", "--map-fallback", "--card-img-bg", "--warn-bg", "--notice-bg",
];
// Chrome tokens: the palette may set these (top bar, header band, art frame, card borders, buttons, chips).
const CHROME_TOKENS = [
  "--accent", "--accent-fg", "--accent-shadow", "--accent2", "--topbar-bg", "--topbar-fg", "--hero-band",
  "--hero-band-fg", "--hero-band-muted", "--hero-border", "--soft", "--soft-border", "--era-pill-bg",
  "--pin-start", "--built", "--focus", "--xref-fg", "--frame-border", "--frame-mat", "--frame-inset", "--card-border",
];

describe("partial palettes: the palette never repaints the page or the reading", () => {
  const light = Object.fromEntries(APP_PALETTES.map((p) => [p, resolve(p, "light")])) as Record<AppPalette, Tokens>;
  const night = Object.fromEntries(APP_PALETTES.map((p) => [p, resolve(p, "night")])) as Record<AppPalette, Tokens>;

  it("palette blocks set chrome tokens only", () => {
    for (const p of ["night", "gospels", "eden"] as const) {
      const own = Object.keys(blockFor(PALETTE_BLOCKS[p]));
      expect(own.filter((k) => BASE_TOKENS.includes(k)), `${p} sets base tokens`).toEqual([]);
      expect(own.length).toBeGreaterThan(10);
    }
  });

  it("keeps parchment page, ink, cards and Scripture identical in all four palettes (light)", () => {
    for (const token of BASE_TOKENS) {
      const values = new Set(APP_PALETTES.map((p) => light[p][token]));
      expect(values.size, `${token} differs by palette in the light theme`).toBe(1);
    }
    for (const p of APP_PALETTES) {
      expect(light[p]["--bg"]).toBe("#f3e6cc");
      expect(light[p]["--panel-input"]).toBe("#fffaf0");
      expect(light[p]["--text-reading"]).toBe("#241c14");
    }
  });

  it("uses the Night theme background under every palette when Night mode is on", () => {
    for (const p of APP_PALETTES) {
      expect(night[p]["--bg"]).toBe("#16110c");
      expect(night[p]["--panel-input"]).toBe("#1a1510");
    }
    for (const token of BASE_TOKENS) {
      const values = new Set(APP_PALETTES.map((p) => night[p][token]));
      expect(values.size, `${token} differs by palette in Night mode`).toBe(1);
    }
  });

  it("Night mode sets base tokens only: it no longer forces the accent or any chrome token to gold", () => {
    const own = Object.keys(blockFor(NIGHT_THEME));
    expect(own.filter((k) => CHROME_TOKENS.includes(k)), "Night base block sets chrome tokens").toEqual([]);
    expect(own).toContain("--bg");
    expect(own).toContain("--ink");
  });

  it("each scene keeps its own palette accents in Night mode", () => {
    const n = (p: AppPalette) => resolve(p, "night");
    expect(n("clay")["--accent"]).toBe("#a5502e"); // Clay rust
    expect(n("eden")["--accent"]).toBe("#3d6b3a"); // Garden green
    expect(n("gospels")["--accent"]).toBe("#247872"); // Morning Light teal
    expect(n("night")["--hero-band"]).toBe("#12182c"); // Night Sky navy band...
    expect(n("night")["--hero-border"]).toBe("#c9a24a"); // ...with a gold rule
    expect(n("night")["--topbar-bg"]).toBe("#12182c");
    const accents = new Set(APP_PALETTES.map((p) => n(p)["--accent"]));
    expect(accents.size).toBe(APP_PALETTES.length);
    // Only Night Sky has a gold button; Clay's Read/primary button stays rust in light and Night.
    expect(n("clay")["--accent"]).toBe(resolve("clay", "light")["--accent"]);
    expect(n("clay")["--accent-fg"]).toBe("#ffffff");
  });

  it("has no palette rule that paints the page, body or reading surfaces", () => {
    for (const file of ["src/app/globals.css", "src/app/friday-fixes.css", "src/app/trivia.css"]) {
      const text = read(file);
      expect(text).not.toMatch(/data-palette="[a-z]+"\]\s*(body|html|main|\.scripture|\.speech|\.verses)/);
    }
    // The only remaining Night Sky selectors tint the top bar.
    const rules = [...css.matchAll(/html\[data-palette="night"\][^{,]*[{,]/g)]
      .map((m) => m[0])
      .filter((r) => r !== 'html[data-palette="night"] {'); // the token block itself
    expect(rules.length).toBeGreaterThan(0);
    for (const r of rules) expect(r).toContain(".topbar");
    expect(css).not.toContain('html[data-palette="night"] body'); // the old full-screen star field is gone
  });

  it("never colors the main title or the book name with an accent token", () => {
    expect(css).toMatch(/\.section-header-title \{[^}]*color: var\(--text-reading, var\(--ink\)\)/);
    expect(css).not.toMatch(/h1[^{}]*\{[^}]*color:\s*var\(--(accent|accent2|soft-border|pin-start)/);
    expect(css).not.toMatch(/\.section-header-title[^{}]*\{[^}]*color:\s*var\(--(accent|accent2)/);
    // On the scene band the title takes the band's own ink (dark ink; cream on the Night Sky navy band), never an accent.
    expect(fridayCss).toMatch(/\.scene-page \.scene-head \.section-header-title \{ color: var\(--hero-band-fg\); \}/);
    for (const p of ["clay", "gospels", "eden"] as const) {
      expect(contrast(light[p]["--hero-band-fg"], light[p]["--hero-band"])).toBeGreaterThanOrEqual(7);
    }
    expect(light.night["--hero-band"]).toBe("#12182c");
    expect(light.night["--hero-band-fg"]).toBe("#f3ead8");
    expect(light.night["--topbar-bg"]).toBe("#12182c");
  });

  it("keeps Scripture and verse numbers on neutral tokens", () => {
    expect(css).toMatch(/\.scripture-text \{[^}]*background: var\(--panel-input\)/);
    expect(css).toMatch(/\.verses sup \{ color: var\(--verse-num\)/);
    expect(css).toMatch(/\.art-frame \{[^}]*border: 5px solid var\(--frame-border\); background: var\(--frame-mat\)/);
  });

  it("fixes the Morning Light accent2 (#2f7c86 failed AA on parchment)", () => {
    expect(light.gospels["--accent2"]).not.toBe("#2f7c86");
    expect(css).not.toMatch(/--[\w-]+:\s*#2f7c86/);
    expect(contrast(light.gospels["--accent2"], "#f3e6cc")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("contrast of every palette text token, light and Night", () => {
  const themes = ["light", "night"] as const;
  // Tokens that can paint small text, checked against every surface they can sit on.
  const TEXT_TOKENS = ["--accent2", "--xref-fg", "--soft-border", "--pin-start"];
  const SURFACES = ["--bg", "--card", "--panel", "--panel-input", "--soft"];

  for (const theme of themes) {
    for (const p of APP_PALETTES) {
      const t = resolve(p, theme);
      it(`${p} / ${theme}: palette text tokens pass AA (4.5:1) on page, cards, panels and chips`, () => {
        for (const token of TEXT_TOKENS) {
          for (const surface of SURFACES) {
            const ratio = contrast(t[token], t[surface]);
            expect(ratio, `${token} ${t[token]} on ${surface} ${t[surface]} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
          }
        }
      });
      it(`${p} / ${theme}: chrome text pairs pass AA`, () => {
        const pairs: [string, string][] = [
          ["--topbar-fg", "--topbar-bg"],
          ["--hero-band-fg", "--hero-band"],
          ["--hero-band-muted", "--hero-band"], // scene-ref, override caption
          ["--accent-fg", "--accent"],
          ["--ink", "--soft"], // back pill, chips
          ["--ink", "--era-pill-bg"],
          ["--text-reading", "--panel-input"],
          ["--muted", "--panel"], // Settings paragraph
          ["--muted", "--bg"],
        ];
        for (const [fg, bg] of pairs) {
          const ratio = contrast(t[fg], t[bg]);
          expect(ratio, `${p}/${theme}: ${fg} ${t[fg]} on ${bg} ${t[bg]} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
        }
        // white label on the "built" status chip
        if (theme === "light") expect(contrast("#ffffff", t["--built"])).toBeGreaterThanOrEqual(4.5);
        // Night mode: the "built" chip uses dark text (#16110c) on the palette's light built color.
        if (theme === "night") expect(contrast("#16110c", t["--built"])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("Night mode: every palette text token is AA on the Night base and well above it on cards and Scripture", () => {
    for (const p of APP_PALETTES) {
      const t = resolve(p, "night");
      expect(t["--bg"]).toBe("#16110c");
      for (const token of TEXT_TOKENS) {
        for (const surface of ["--bg", "--card", "--panel", "--panel-input", "--panel-saved", "--soft", "--era-pill-bg"]) {
          const ratio = contrast(t[token], t[surface]);
          expect(ratio, `Night ${p}: ${token} ${t[token]} on ${surface} ${t[surface]} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
        }
      }
      // Non-text accents: the button fill and focus ring stay visible (3:1) on the Night page.
      expect(contrast(t["--accent"], t["--bg"]), `${p} accent on Night page`).toBeGreaterThanOrEqual(3);
      expect(contrast(t["--focus"], t["--bg"]), `${p} focus ring on Night page`).toBeGreaterThanOrEqual(3);
      expect(contrast(t["--frame-border"], t["--bg"]), `${p} art frame on Night page`).toBeGreaterThanOrEqual(3);
      // Band and top bar type, and the white or dark label on the accent button.
      expect(contrast(t["--hero-band-fg"], t["--hero-band"])).toBeGreaterThanOrEqual(7);
      expect(contrast(t["--hero-band-muted"], t["--hero-band"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t["--topbar-fg"], t["--topbar-bg"])).toBeGreaterThanOrEqual(7);
      expect(contrast(t["--accent-fg"], t["--accent"])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t["--ink"], t["--soft"])).toBeGreaterThanOrEqual(7);
    }
  });

  it("scene override lines meet AA on their header bands", () => {
    const ns = resolve("night", "light");
    const garden = resolve("eden", "light");
    expect(ns["--hero-band-muted"]).toBe("#cbbba6");
    expect(garden["--hero-band-muted"]).toBe("#3f4e3e");
    expect(contrast(ns["--hero-band-muted"], ns["--hero-band"])).toBeGreaterThanOrEqual(9);
    expect(contrast(garden["--hero-band-muted"], garden["--hero-band"])).toBeGreaterThanOrEqual(5.5);
    for (const p of APP_PALETTES) {
      const t = resolve(p, "light");
      expect(contrast(t["--hero-band-muted"], t["--hero-band"])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("defines every chrome token for every palette", () => {
    for (const p of APP_PALETTES) {
      const t = resolve(p, "light");
      for (const token of CHROME_TOKENS) expect(t[token], `${p} missing ${token}`).toBeTruthy();
    }
  });
});

describe("Settings: the Appearance note under Night mode", () => {
  it("uses Barry's exact wording", () => {
    expect(PALETTE_MOOD_NOTE).toBe(
      "The page stays parchment, or Night if you choose it. Accent colors set the mood of the passage — Earthy Clay for most of the Old Testament, Morning Light for the Gospels, and Garden for the early chapters of Genesis. A few scenes use Night Sky.",
    );
  });

  it("names four palettes, treats Night as the reader's choice, and invents no fifth", () => {
    for (const label of ["Earthy Clay", "Morning Light", "Garden", "Night Sky"]) expect(PALETTE_MOOD_NOTE).toContain(label);
    expect(PALETTE_MOOD_NOTE).toContain("or Night if you choose it");
    expect(PALETTE_MOOD_NOTE).not.toMatch(/fifth|five/i);
    expect(PALETTE_MOOD_NOTE).not.toMatch(/first day/i);
    expect(APP_PALETTES).toHaveLength(4);
  });

  it("renders directly under the Night mode toggle, before Show verse of the day", () => {
    const menu = read("src/components/SettingsMenu.tsx");
    const night = menu.indexOf('label="Night mode"');
    const note = menu.indexOf("{PALETTE_MOOD_NOTE}");
    const votd = menu.indexOf('label="Show verse of the day"');
    expect(night).toBeGreaterThan(0);
    expect(note).toBeGreaterThan(night);
    expect(votd).toBeGreaterThan(note);
    expect(menu).toContain('data-testid="settings-appearance-note"');
  });

  it("is muted, small and uses the theme's muted token in both themes", () => {
    expect(css).toMatch(/\.settings-appearance-note \{[^}]*font-size: 0\.85rem[^}]*color: var\(--muted\)/);
    expect(contrast(resolve("clay", "light")["--muted"], resolve("clay", "light")["--panel"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(resolve("clay", "night")["--muted"], resolve("clay", "night")["--panel"])).toBeGreaterThanOrEqual(7);
  });
});

describe("scene override caption: only where a scene differs from its book", () => {
  it("says the exact lines on Day One and the Eden scenes", () => {
    expect(sceneOverrideCaption(getScene("creation-light")!)).toBe("Night Sky — for the first day.");
    expect(sceneOverrideCaption(getScene("garden-of-eden")!)).toBe("Garden — for the early chapters of Genesis.");
    for (const id of ["creation-sky-sea-land", "creation-people", "the-fall", "the-flood", "tower-of-babel"]) {
      expect(sceneOverrideCaption(getScene(id)!)).toBe("Garden — for the early chapters of Genesis.");
    }
  });

  it("Night Sky is captioned on Day One only; the old night, fire and glory caption is gone", () => {
    // Registered books: no Night Sky caption except Day One.
    for (const slug of listBookSlugs()) {
      const book = getRawBookIndex(slug)!;
      for (const entry of scenesInStoryOrder(book)) {
        const scene = { id: entry.id, book: book.name, palette: entry.palette };
        const caption = sceneOverrideCaption(scene);
        if (caption) expect(caption, `${book.name}/${entry.id}`).not.toMatch(/night, fire and glory/i);
        if (caption?.startsWith("Night Sky")) expect(entry.id).toBe("creation-light");
      }
    }
    // Every book JSON on disk (Numbers is data-only for now): Day One plus 14 other scenes keep Night Sky.
    const nightScenes: { id: string; book: string }[] = [];
    for (const slug of ["genesis", "exodus", "numbers", "ruth"]) {
      const json = JSON.parse(read(`src/data/books/${slug}.json`));
      for (const e of json.scenes) if (e.palette === "night") nightScenes.push({ id: e.id, book: json.name });
    }
    expect(nightScenes).toHaveLength(15);
    for (const s of nightScenes.filter((n) => n.id !== "creation-light")) {
      expect(sceneOverrideCaption({ id: s.id, book: s.book, palette: "night" }), s.id).toBeNull();
    }
    expect(sceneOverrideCaption({ id: "creation-light", book: "Genesis", palette: "night" })).toBe("Night Sky — for the first day.");
    expect(read("src/lib/palette.ts")).not.toContain("night, fire and glory.\"");
  });

  it("five scenes are back on their book default, Earthy Clay, matched by scene id", () => {
    const back: [string, string][] = [
      ["ruth", "at-the-threshing-floor"], // Ruth 3
      ["exodus", "exodus-i-am-the-lord"], // Exodus 6
      ["exodus", "exodus-the-final-plague-announced"],
      ["numbers", "the-leaders-offerings-days-7-12"],
      ["numbers", "a-star-out-of-jacob"],
    ];
    for (const [slug, id] of back) {
      const entry = JSON.parse(read(`src/data/books/${slug}.json`)).scenes.find((e: { id: string }) => e.id === id);
      expect(entry, id).toBeTruthy();
      expect(entry.palette, id).toBe("clay");
      const row = JSON.parse(read(`src/data/ot-scenes/${slug}.json`)).scenes.find((r: { id: string }) => r.id === id);
      expect(row.palette, `${id} (scene row)`).toBe("clay");
    }
    expect(paletteForScene({ id: "at-the-threshing-floor", book: "Ruth" })).toBe("clay");
    expect(sceneOverrideCaption({ id: "at-the-threshing-floor", book: "Ruth" })).toBeNull();
    // Neighbours that stay Night Sky.
    expect(JSON.parse(read("src/data/books/exodus.json")).scenes.find((e: { id: string }) => e.id === "exodus-the-passover").palette).toBe("night");
    expect(JSON.parse(read("src/data/books/numbers.json")).scenes.find((e: { id: string }) => e.id === "fire-at-taberah").palette).toBe("night");
  });

  it("shows nothing on ordinary reading pages", () => {
    expect(sceneOverrideCaption(getScene("abram-called")!)).toBeNull();
    expect(sceneOverrideCaption(getScene("covenant-promise")!)).toBeNull();
    expect(sceneOverrideCaption(getScene("shepherds-angels")!)).toBeNull();
    expect(sceneOverrideCaption(getScene("word-was-god")!)).toBeNull();
  });

  it("derives from data: a caption exactly when the scene palette differs from the book default", () => {
    let withCaption = 0;
    for (const slug of listBookSlugs()) {
      const book = getRawBookIndex(slug)!;
      for (const entry of scenesInStoryOrder(book)) {
        const scene = { id: entry.id, book: book.name, palette: entry.palette };
        // Night Sky outside Genesis is a scene override with no caption (Day One is the only Night Sky caption).
        const differs =
          paletteForScene(scene) !== paletteForBookName(book.name) &&
          !(paletteForScene(scene) === "night" && book.name !== "Genesis");
        const caption = sceneOverrideCaption(scene);
        expect(caption !== null, `${book.name} / ${entry.id}`).toBe(differs);
        if (caption) {
          withCaption += 1;
          expect(caption).toMatch(/^(Night Sky|Garden|Morning Light|Earthy Clay) — for .+\.$/);
        }
      }
    }
    for (const s of scenes) {
      const differs =
        paletteForScene(s) !== paletteForBookName(s.book) && !(paletteForScene(s) === "night" && s.book !== "Genesis");
      expect(sceneOverrideCaption(s) !== null).toBe(differs);
    }
    expect(withCaption).toBeGreaterThan(15);
    // Scans every scene of all 66 books; allow headroom over the 5 s default when the machine is busy.
  }, 30000);

  it("renders the line under the back pill and above the title, never inside it", () => {
    const page = read("src/app/scene/[id]/page.tsx");
    const back = page.indexOf("<BackButton");
    const line = page.indexOf('data-testid="scene-mood-line"');
    const title = page.indexOf("<SectionHeader as=\"div\" title={title}");
    expect(back).toBeGreaterThan(0);
    expect(line).toBeGreaterThan(back);
    expect(title).toBeGreaterThan(line);
    expect(page).toContain("sceneOverrideCaption");
    // Reading pages never import the caption.
    expect(read("src/app/book/[slug]/[chapter]/page.tsx")).not.toContain("sceneOverrideCaption");
    expect(read("src/app/read/[slug]/[chapter]/page.tsx")).not.toContain("sceneOverrideCaption");
    expect(fridayCss).toMatch(/\.scene-mood-line \{[^}]*font-size: 0\.85rem[^}]*color: var\(--hero-band-muted\)/);
  });
});
