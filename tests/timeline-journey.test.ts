import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { builtScenesInStoryOrder, getBookIndex, getRawBookIndex, listBookSlugs, scenesInStoryOrder } from "@/lib/books";
import { eraTickRanges, journeyPinKind } from "@/lib/timelineJourney";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

describe("journey pin kinds and era ticks", () => {
  const book = getBookIndex("genesis");

  it("treats Day One as a glow, other creation days as fading glows, and Eden onward as path pins", () => {
    if (!book) throw new Error("missing genesis index");
    const byId = Object.fromEntries(scenesInStoryOrder(book).map((s) => [s.id, journeyPinKind(s)]));
    expect(byId["creation-light"]).toBe("day-one");
    expect(byId["creation-sky-sea-land"]).toBe("creation-glow");
    expect(byId["creation-sun-stars-animals"]).toBe("creation-glow");
    expect(byId["creation-people"]).toBe("path");
    expect(byId["garden-of-eden"]).toBe("path");
    expect(byId["the-fall"]).toBe("path");
    expect(byId["east-of-eden"]).toBe("path");
    expect(scenesInStoryOrder(book).filter((s) => journeyPinKind(s) === "day-one")).toHaveLength(1);
    const raw = getRawBookIndex("genesis");
    if (!raw) throw new Error("missing raw genesis");
    const rawKinds = Object.fromEntries(scenesInStoryOrder(raw).map((s) => [s.id, journeyPinKind(s)]));
    expect(rawKinds["abram-called"]).toBe("path");
    expect(rawKinds["joseph-to-egypt"]).toBe("path");
  });

  it("spans era ticks under the v1 pins, while raw data keeps later periods", () => {
    if (!book) throw new Error("missing genesis index");
    const ticks = eraTickRanges(scenesInStoryOrder(book), book.periods);
    expect(ticks).toEqual([
      { id: "primeval", label: "Primeval story", start: 1, end: 17 },
      { id: "patriarchs", label: "Patriarchs", start: 18, end: 58 },
      { id: "egypt-sojourn", label: "Joseph in Egypt", start: 59, end: 74 },
    ]);
    const raw = getRawBookIndex("genesis");
    if (!raw) throw new Error("missing raw genesis");
    expect(eraTickRanges(scenesInStoryOrder(raw), raw.periods)).toEqual([
      { id: "primeval", label: "Primeval story", start: 1, end: 17 },
      { id: "patriarchs", label: "Patriarchs", start: 18, end: 58 },
      { id: "egypt-sojourn", label: "Joseph in Egypt", start: 59, end: 74 },
    ]);
  });
});

describe("journey-path TimelineStrip wiring", () => {
  it("opens with a non-pin void band, then numbered v1 pins with Soon labels and era ticks", () => {
    const strip = src("src/components/book/TimelineStrip.tsx");
    const hub = src("src/components/book/BookHubClient.tsx");
    const css = src("src/app/globals.css");

    expect(strip).toContain('data-testid="timeline-journey"');
    expect(strip).toContain('data-testid="timeline-void"');
    expect(strip).toContain("Nothing yet");
    expect(strip).toContain("Genesis 1:1–2");
    expect(strip).toMatch(/aria-label=\{?"Nothing yet, Genesis 1:1–2/);
    expect(strip).toContain("timeline-soon-label");
    expect(strip).toContain("Soon");
    expect(strip).toContain("timeline-era-ticks");
    expect(strip).toContain("timeline-period-row");
    expect(strip).toContain("TimelinePeriodRow");
    expect(strip).toContain("timeline-era-mark");
    expect(strip).toContain("aria-pressed");
    expect(strip).toContain("aria-label={label}");
    expect(strip).toContain("scene.order");
    expect(strip).toContain("--timeline-pins");
    expect(strip).toContain("day-one");
    expect(strip).toContain("creation-glow");
    expect(strip).toContain("timeline-route-rust");
    // The void is a labeled band, not a scene pin or link.
    const voidBlock = strip.slice(strip.indexOf("timeline-void"), strip.indexOf("timeline-track"));
    expect(voidBlock).not.toMatch(/<Link/);
    expect(voidBlock).not.toMatch(/href=\{`\/scene/);

    expect(hub).not.toContain("TimelineStrip");
    expect(hub).not.toContain("TimelinePeriodRow");
    expect(hub).toContain('/timeline');

    expect(css).toContain(".timeline-journey");
    expect(css).toContain(".timeline-route-rust");
    expect(css).toContain("#a5502e");
    expect(css).toContain("#2f6f6a");
    expect(css).toContain("#c9a24a");
    expect(css).toContain("#fbf4e1");
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/);
    expect(css).toContain(".timeline-mark.day-one .timeline-pin");
    expect(css).toContain(".timeline-mark.path.soon .timeline-pin");
    expect(css).toContain("minmax(92px");
    expect(css).toMatch(/@media \(min-width:\s*1024px\)/);
    expect(css).toContain("--timeline-pins");
    expect(css).toMatch(/\.timeline-mark-name \{[^}]*background:\s*#fbf4e1/);
    expect(css).toMatch(/\.timeline-mark-name \{[^}]*color:\s*#3b2f25/);
    expect(css).not.toContain(".timeline-stops > .timeline-stop:nth-child(-n+2) .timeline-mark");
  });


  it("lets you scroll past the last pin with padding, including on desktop", () => {
    const css = src("src/app/globals.css");

    expect(css).toMatch(/\.timeline-journey \{[^}]*width:\s*max-content/);
    expect(css).toMatch(/\.timeline-stop,[^{]*\{[^}]*min-width:\s*0/);
    expect(css).toMatch(/\.timeline-track \{[^}]*width:\s*calc\(var\(--timeline-pins, 7\) \* 92px \+ 2 \* var\(--timeline-track-pad-x\)\)/);
    expect(css).toContain("--timeline-track-pad-x");
    expect(css).toMatch(
      /min-width:\s*calc\(var\(--timeline-pins, 7\) \* 92px \+ 2 \* var\(--timeline-track-pad-x\)\)/,
    );
    expect(css).toMatch(/\.timeline-scroll \{[^}]*overflow-x:\s*auto/);
    expect(css).toMatch(/\.timeline-scroll \{[^}]*padding:\s*4px 16px 14px/);
    expect(css).toMatch(/\.timeline-scroll \{[^}]*scroll-padding-inline:\s*16px/);
    expect(css).toMatch(/\.timeline-scroll \{[^}]*padding-inline-end:\s*64px/);
    expect(css).toMatch(/\.timeline-stop:last-child \{[^}]*scroll-snap-align:\s*end/);
    expect(css).toMatch(
      /left:\s*var\(--timeline-track-pad-x\);\s*right:\s*var\(--timeline-track-pad-x\)/,
    );

    const mediaStart = css.indexOf("/* Desktop: keep 92px pin columns");
    const mediaOpen = css.indexOf("{", mediaStart);
    let depth = 0;
    let mediaEnd = mediaOpen;
    for (let i = mediaOpen; i < css.length; i++) {
      if (css[i] === "{") depth++;
      if (css[i] === "}") {
        depth--;
        if (depth === 0) {
          mediaEnd = i + 1;
          break;
        }
      }
    }
    const desktopMedia = css.slice(mediaStart, mediaEnd);
    expect(desktopMedia).toMatch(/overflow-x:\s*auto/);
    expect(desktopMedia).not.toMatch(/overflow-x:\s*hidden/);
    expect(desktopMedia).not.toMatch(/minmax\(0,\s*1fr\)/);
    expect(desktopMedia).toContain("width: max-content");
    expect(desktopMedia).toContain("min-width: 100%");
    expect(desktopMedia).toMatch(
      /min-width:\s*calc\(var\(--timeline-pins, 7\) \* 92px \+ 2 \* var\(--timeline-track-pad-x\)\)/,
    );
    expect(desktopMedia).toMatch(
      /width:\s*calc\(var\(--timeline-pins, 7\) \* 92px \+ 2 \* var\(--timeline-track-pad-x\)\)/,
    );

    for (const width of ["1280px", "1600px"]) {
      const start = css.indexOf(`@media (min-width: ${width})`);
      expect(start).toBeGreaterThan(-1);
      const open = css.indexOf("{", start);
      let depth = 0;
      let end = open;
      for (let i = open; i < css.length; i++) {
        if (css[i] === "{") depth++;
        if (css[i] === "}") {
          depth--;
          if (depth === 0) {
            end = i + 1;
            break;
          }
        }
      }
      const media = css.slice(start, end);
      expect(media, `${width} should keep the timeline scrollable`).toMatch(/\.timeline-scroll \{[^}]*overflow-x:\s*auto/);
      expect(media).not.toMatch(/\.timeline-scroll \{[^}]*overflow-x:\s*hidden/);
      expect(media).toMatch(
        /min-width:\s*calc\(var\(--timeline-pins, 7\) \* 92px \+ 2 \* var\(--timeline-track-pad-x\)\)/,
      );
    }
  });

  it("does not add a characters page or cartoon figure markup", () => {
    expect(fs.existsSync(path.join(root, "src/app/characters"))).toBe(false);
    expect(fs.existsSync(path.join(root, "src/app/characters/page.tsx"))).toBe(false);
    const strip = src("src/components/book/TimelineStrip.tsx");
    expect(strip).not.toMatch(/character-tile|cartoon|vector character/i);
  });

  it("puts every period label in a pinned wrapping row with no overflow-x scroll", () => {
    const book = getBookIndex("genesis");
    const strip = src("src/components/book/TimelineStrip.tsx");
    const hub = src("src/components/book/BookHubClient.tsx");
    const css = src("src/app/globals.css");
    if (!book) throw new Error("missing genesis index");
    expect(book.periods.map((p) => p.label)).toEqual(["Primeval story", "Patriarchs", "Joseph in Egypt"]);
    expect(strip).toContain("data-testid=\"timeline-period-row\"");
    expect(strip).toContain("periods.map");
    expect(strip).toContain("{period.label}");
    expect(hub).not.toContain("TimelinePeriodRow");
    expect(hub).toContain("hub-sticky-stack");
    expect(hub).toContain('/timeline');
    expect(css).toMatch(/\.timeline-period-row \{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.timeline-period-row \{[^}]*overflow-x:\s*visible/);
    expect(css).not.toMatch(/\.timeline-period-row \{[^}]*overflow-x:\s*(auto|scroll)/);
    expect(css).toMatch(/\.timeline-period-row \.timeline-era-label \{[^}]*min-height:\s*44px/);
    // In-track labels remain as visual marks, not the control.
    const ticks = strip.slice(strip.indexOf("timeline-era-ticks"));
    expect(ticks).toContain("timeline-era-mark");
    expect(ticks).not.toContain("<button");
  });
});

describe("timeline covers every built scene", () => {
  it("includes every built scene for each book, in the list the hub passes to the strip", () => {
    const hub = src("src/components/book/BookHubClient.tsx");
    const strip = src("src/components/book/TimelineStrip.tsx");
    expect(hub).toContain("scenesInStoryOrder(book)");
    expect(hub).not.toContain("TimelineStrip");
    expect(strip).toContain("scenes.map");
    expect(strip).not.toMatch(/scenes\.filter\(/);

    const slugs = listBookSlugs();
    expect(slugs.length).toBeGreaterThan(0);
    expect(slugs).toContain("genesis");

    for (const slug of slugs) {
      const book = getBookIndex(slug);
      if (!book) throw new Error(`missing scoped index for ${slug}`);
      const timeline = scenesInStoryOrder(book);
      const built = builtScenesInStoryOrder(book);
      const ids = new Set(timeline.map((scene) => scene.id));
      const missing = built.filter((scene) => !ids.has(scene.id)).map((scene) => scene.id);
      expect(missing, `${slug} timeline is missing built scenes`).toEqual([]);
      expect(timeline.map((scene) => scene.id)).toEqual(
        [...book.scenes].sort((a, b) => a.order - b.order).map((scene) => scene.id),
      );

      const raw = getRawBookIndex(slug);
      if (!raw) throw new Error(`missing raw index for ${slug}`);
      const scopedIds = new Set(book.scenes.map((scene) => scene.id));
      for (const scene of raw.scenes.filter((entry) => entry.status === "built")) {
        if (!scopedIds.has(scene.id)) continue;
        expect(ids.has(scene.id), `${slug} is missing built scene ${scene.id}`).toBe(true);
      }
    }

    const genesis = getBookIndex("genesis");
    const rawGenesis = getRawBookIndex("genesis");
    if (!genesis || !rawGenesis) throw new Error("missing genesis");
    const rawBuilt = rawGenesis.scenes.filter((scene) => scene.status === "built");
    const hubIds = new Set(scenesInStoryOrder(genesis).map((scene) => scene.id));
    expect(rawBuilt).toHaveLength(74);
    expect(rawBuilt.filter((scene) => !hubIds.has(scene.id))).toEqual([]);
  });
});

function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((i) => {
    const channel = parseInt(value.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

describe("timeline label contrast", () => {
  it("keeps every timeline text color pair at WCAG AA 4.5:1", () => {
    const css = src("src/app/globals.css");
    const nightCss = css.slice(css.indexOf('html[data-theme="night"]'));

    expect(css).toMatch(/\.timeline-mark-name \{[^}]*background:\s*#fbf4e1/);
    expect(css).toMatch(/\.timeline-mark-name \{[^}]*color:\s*#3b2f25/);
    expect(css).toMatch(/\.timeline-era-mark \{[^}]*background:\s*#fbf4e1/);
    expect(css).toMatch(/\.timeline-era-mark \{[^}]*color:\s*#3b2f25/);
    expect(css).toMatch(/\.timeline-soon-label \{[^}]*background:\s*#fbf4e1/);
    expect(css).toMatch(/\.timeline-soon-label \{[^}]*color:\s*#a5502e/);
    expect(nightCss).toMatch(/\.timeline-mark-name,[\s\S]*?background:\s*#fbf4e1/);
    expect(nightCss).toMatch(/\.timeline-mark-name,[\s\S]*?color:\s*#3b2f25/);

    const pairs: [string, string, string][] = [
      ["scene title ink on parchment pill", "#3b2f25", "#fbf4e1"],
      ["era mark ink on parchment pill", "#3b2f25", "#fbf4e1"],
      ["soon label rust on parchment", "#a5502e", "#fbf4e1"],
      ["void title on night sky", "#f3ead8", "#0c1220"],
      ["void kicker on night sky", "#9aa3b8", "#0c1220"],
      ["void gold on night sky", "#c9a24a", "#0c1220"],
      ["path pin parchment on teal", "#fbf4e1", "#2f6f6a"],
      ["day-one ink on gold", "#3b2f25", "#c9a24a"],
      ["day-one ink on cream center", "#3b2f25", "#fff8e8"],
      ["creation ink on sage edge", "#243028", "#7da56f"],
      ["creation ink on pale center", "#243028", "#f7faf0"],
      ["clay period label", "#3b2f25", "#f2e2c1"],
      ["night period label", "#f3ead8", "#1c243c"],
      ["teal period label", "#3b2f25", "#e4efec"],
      ["sage period label", "#3b2f25", "#e8f0d8"],
      ["active period parchment on teal", "#fbf4e1", "#2f6f6a"],
    ];

    for (const [label, fg, bg] of pairs) {
      const ratio = contrastRatio(fg, bg);
      expect(ratio, `${label} ${fg} on ${bg} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
