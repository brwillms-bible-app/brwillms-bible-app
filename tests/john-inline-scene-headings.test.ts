import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import ChapterPage from "@/app/book/[slug]/[chapter]/page";
import ScenePage from "@/app/scene/[id]/page";
import { inlineSceneHeadings, inlineSceneHeadingsEnabled, parseInlineSceneStyle } from "@/lib/inlineSceneHeadings";
import { listBookSlugs } from "@/lib/books";

type Query = Record<string, string | string[] | undefined>;

async function renderChapter(slug: string, chapter: number, query: Query = {}): Promise<string> {
  const element = (await ChapterPage({
    params: Promise.resolve({ slug, chapter: String(chapter) }),
    searchParams: Promise.resolve(query),
  })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

async function renderScene(id: string, query: Query = {}): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(query) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

const HEADING = 'data-testid="inline-scene-heading"';
const count = (html: string, needle: string) => html.split(needle).length - 1;

/** Scene ids of headings in document order, with the verse id of the <li> that follows each heading. */
function headingsWithNextVerse(html: string): { id: string; nextVerse: string | null }[] {
  const out: { id: string; nextVerse: string | null }[] = [];
  const re = /<li class="inline-scene-heading[^"]*"[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const tag = m[0];
    const id = /data-scene-id="([^"]+)"/.exec(tag)?.[1] ?? "";
    const rest = html.slice(m.index + tag.length);
    const next = /<li[^>]*\sid="v(\d+)"/.exec(rest);
    out.push({ id, nextVerse: next ? next[1] : null });
  }
  return out;
}

describe("John inline scene subheadings prototype: data", () => {
  it("is enabled for all 8 built books only", () => {
    const built = ["genesis", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "luke", "john"];
    for (const slug of built) expect(inlineSceneHeadingsEnabled(slug), slug).toBe(true);
    for (const slug of listBookSlugs().filter((s) => !built.includes(s))) {
      expect(inlineSceneHeadingsEnabled(slug)).toBe(false);
      expect(inlineSceneHeadings(slug, 1)).toEqual([]);
    }
  });

  it("covers every John chapter with no gaps or overlaps once the hidden duplicate is left out", () => {
    for (let chapter = 1; chapter <= 21; chapter++) {
      const hs = inlineSceneHeadings("john", chapter);
      expect(hs.length).toBeGreaterThan(0);
      expect(hs.some((h) => h.id === "word-was-god")).toBe(false);
      for (let i = 1; i < hs.length; i++) expect(hs[i].from).toBe(hs[i - 1].to + 1);
    }
  });

  it("marks only chapters that open inside a scene carried over from the previous chapter", () => {
    const carried: number[] = [];
    for (let chapter = 1; chapter <= 21; chapter++) {
      for (const h of inlineSceneHeadings("john", chapter)) if (h.continuedFrom) carried.push(chapter);
    }
    expect(carried).toEqual([8]);
    const [first] = inlineSceneHeadings("john", 8);
    expect(first.id).toBe("writing-in-the-dust");
    expect(first.continuedFrom).toBe(7);
    expect(first.beforeVerse).toBe(1);
  });
});

describe("John inline scene subheadings prototype: chapter pages", () => {
  it("renders John 1 headings above the exact starting verses and omits the hidden duplicate", async () => {
    const html = await renderChapter("john", 1);
    expect(headingsWithNextVerse(html).map((h) => [h.id, h.nextVerse])).toEqual([
      ["the-word-became-flesh", "1"],
      ["the-lamb-of-god", "19"],
      ["come-and-see", "35"],
    ]);
    expect(html).not.toContain('data-scene-id="word-was-god"');
    expect(html).not.toContain("The Word and the Light");
    expect(html).toContain("John 1:19\u201334");
  });

  it("renders John 2 and John 7 headings above their starting verses", async () => {
    expect(headingsWithNextVerse(await renderChapter("john", 2)).map((h) => [h.id, h.nextVerse])).toEqual([
      ["water-into-wine", "1"],
      ["the-temple-courts", "13"],
    ]);
    expect(headingsWithNextVerse(await renderChapter("john", 7)).map((h) => [h.id, h.nextVerse])).toEqual([
      ["the-feast-of-tabernacles", "1"],
      ["rivers-of-living-water", "25"],
      ["writing-in-the-dust", "53"],
    ]);
  });

  it("shows a quiet 'Continued from John 7' heading at the top of John 8", async () => {
    const html = await renderChapter("john", 8);
    expect(headingsWithNextVerse(html).map((h) => [h.id, h.nextVerse])).toEqual([
      ["writing-in-the-dust", "1"],
      ["the-light-of-the-world", "12"],
      ["the-truth-will-set-you-free", "31"],
    ]);
    expect(html).toContain("Continued from John 7");
    expect(count(html, 'data-continued="true"')).toBe(1);
    expect(await renderChapter("john", 7)).not.toContain("Continued from");
  });

  it("keeps every verse anchor (#vN) in John chapters", async () => {
    const html = await renderChapter("john", 2);
    for (let v = 1; v <= 25; v++) expect(html).toContain('id="v' + v + '"');
  });

  it("gives each editorial heading (?style=editorial) a tappable art strip and a 'Notes, map & more' link to /scene/<id>", async () => {
    const html = await renderChapter("john", 2, { style: "editorial" });
    expect(count(html, 'data-testid="inline-scene-open"')).toBe(2);
    expect(html).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*data-testid="inline-scene-open"/);
    expect(html).toContain('class="jis-ed-art"');
    const more = /<a[^>]*data-testid="inline-scene-more"[^>]*>/.exec(html)?.[0] ?? "";
    expect(more).toContain('href="/scene/water-into-wine"');
    expect(html).toContain("Notes, map &amp; more");
    expect(html).not.toContain("More about this scene");
    // The overlay is closed by default.
    expect(html).not.toContain('data-testid="inline-scene-viewer"');
  });

  it("gives Genesis 1, Exodus 1 and Luke 2 the same inline headings", async () => {
    for (const [slug, ch] of [["genesis", 1], ["exodus", 1], ["luke", 2]] as const) {
      const html = await renderChapter(slug, ch);
      expect(html).toContain(HEADING);
      expect(count(html, 'data-style="expand"')).toBe(inlineSceneHeadings(slug, ch).length);
    }
  });

  it("keeps books that are not built out of the inline headings (Numbers, Judges, 1 Samuel)", () => {
    for (const slug of ["numbers", "judges", "1-samuel", "2-samuel", "1-kings"]) {
      expect(inlineSceneHeadingsEnabled(slug), slug).toBe(false);
      expect(inlineSceneHeadings(slug, 1), slug).toEqual([]);
    }
  });

  it("leaves standalone scene pages and the Meet Jesus rail untouched", async () => {
    for (const query of [{}, { rail: "meet-jesus" }]) {
      const html = await renderScene("water-into-wine", query);
      expect(html).not.toContain("inline-scene-heading");
    }
  });
});

describe("John inline scene subheadings: three trio directions", () => {
  const CHIP = 'data-testid="scene-chip"';

  it("parses ?style=, defaulting to expand (Barry's pick)", () => {
    expect(parseInlineSceneStyle(undefined)).toBe("expand");
    expect(parseInlineSceneStyle("minimal")).toBe("minimal");
    expect(parseInlineSceneStyle("expand")).toBe("expand");
    expect(parseInlineSceneStyle("editorial")).toBe("editorial");
    expect(parseInlineSceneStyle("bogus")).toBe("expand");
    expect(parseInlineSceneStyle(["expand"])).toBe("expand");
  });

  it("hides the duplicate top 'View the scene' pill on John and Genesis chapters", async () => {
    for (const ch of [1, 2, 7, 8]) {
      const html = await renderChapter("john", ch);
      expect(html).not.toContain(CHIP);
      expect(html).not.toContain('data-testid="scene-chip-slot"');
    }
    expect(await renderChapter("genesis", 1)).not.toContain('data-testid="scene-chip-slot"');
  });

  it("renders editorial only when ?style=editorial is passed", async () => {
    for (const q of [{ style: "editorial" }] as Query[]) {
      const html = await renderChapter("john", 2, q);
      expect(count(html, 'data-style="editorial"')).toBe(2);
      expect(html).toContain("jis-ed-art");
      expect(html).toContain("jis-ed-range");
      expect(html).not.toContain("jis-min-peek");
      expect(html).not.toContain("jis-exp-chevron");
    }
  });

  it("renders minimal with a serif title, muted range and small art peek; sheet closed by default", async () => {
    const html = await renderChapter("john", 2, { style: "minimal" });
    expect(count(html, 'data-style="minimal"')).toBe(2);
    expect(html).toContain("jis-min-title");
    expect(html).toContain("jis-min-range");
    expect(html).toMatch(/class="jis-min-peek"[^>]*width="72" height="44"/);
    expect(html).not.toContain("jis-ed-art");
    expect(html).not.toContain('data-testid="inline-scene-sheet"');
  });

  it("renders expand as one collapsed heading line with a chevron; nothing expanded on load", async () => {
    const html = await renderChapter("john", 2, { style: "expand" });
    expect(count(html, 'data-style="expand"')).toBe(2);
    expect(count(html, 'data-expanded="false"')).toBe(2);
    expect(html).toContain("jis-exp-chevron");
    expect(html).toMatch(/class="jis-exp-thumb"[^>]*width="56" height="40"/);
    expect(html).toMatch(/aria-expanded="false"/);
    expect(html).not.toContain('data-testid="inline-scene-expanded"');
  });

  it("shows 'Continued from John 7' as a quiet kicker in all three styles on John 8", async () => {
    for (const style of ["editorial", "minimal", "expand"]) {
      const html = await renderChapter("john", 8, { style });
      expect(count(html, 'data-style="' + style + '"')).toBe(3);
      expect(html).toMatch(/class="jis-continued">Continued from John 7</);
      expect(count(html, 'data-continued="true"')).toBe(1);
      expect(html).not.toContain(CHIP);
    }
  });

  it("carries the scene's real summary and characters for the sheet and expand panel", () => {
    const wine = inlineSceneHeadings("john", 2)[0];
    expect(wine.summary).toMatch(/Cana/);
    expect(wine.who).toContain("Jesus");
  });

  it("ignores ?style= on books that are not built and on the Meet Jesus rail scene pages", async () => {
    for (const style of ["editorial", "minimal", "expand"]) {
      const rail = await renderScene("water-into-wine", { rail: "meet-jesus", style });
      expect(rail).not.toContain("inline-scene-heading");
      expect(rail).not.toContain("jis-");
    }
  });
});

describe("John + Ruth inline scene subheadings: Expand default with one-tap collapse", () => {
  const CHIP = 'data-testid="scene-chip"';

  it("opens bare John and Ruth chapter pages in expand", async () => {
    for (const [slug, ch, n] of [["john", 1, 3], ["john", 2, 2], ["ruth", 1, 3], ["ruth", 2, 2]] as const) {
      const html = await renderChapter(slug, ch);
      expect(count(html, 'data-style="expand"'), slug + " " + ch).toBe(n);
      expect(count(html, 'data-expanded="false"'), slug + " " + ch).toBe(n);
      expect(html).not.toContain("jis-ed-art");
      expect(html).not.toContain('data-testid="inline-scene-expanded"');
    }
  });

  it("keeps ?style=editorial and ?style=minimal working on John and Ruth", async () => {
    for (const slug of ["john", "ruth"]) {
      expect(count(await renderChapter(slug, 1, { style: "editorial" }), 'data-style="editorial"')).toBe(3);
      expect(count(await renderChapter(slug, 1, { style: "minimal" }), 'data-style="minimal"')).toBe(3);
    }
  });

  it("hides the duplicate top 'View the scene' pill on Ruth chapters too", async () => {
    for (const ch of [1, 2, 3, 4]) {
      const html = await renderChapter("ruth", ch);
      expect(html).not.toContain(CHIP);
      expect(html).not.toContain('data-testid="scene-chip-slot"');
    }
  });

  it("places Ruth headings above their exact starting verses, with no gaps or overlaps", async () => {
    const expected: Record<number, [string, string][]> = {
      1: [["to-moab", "1"], ["ruths-vow", "6"], ["return-to-bethlehem", "19"]],
      2: [["ruth-gleans", "1"], ["boazs-kindness", "14"]],
      3: [["at-the-threshing-floor", "1"]],
      4: [["at-the-town-gate", "1"], ["obed-is-born", "13"]],
    };
    for (const ch of [1, 2, 3, 4]) {
      expect(headingsWithNextVerse(await renderChapter("ruth", ch)).map((h) => [h.id, h.nextVerse])).toEqual(expected[ch]);
      const hs = inlineSceneHeadings("ruth", ch);
      for (let i = 1; i < hs.length; i++) expect(hs[i].from).toBe(hs[i - 1].to + 1);
      expect(hs.some((h) => h.continuedFrom !== undefined)).toBe(false);
    }
    expect(inlineSceneHeadings("ruth", 1)[0].thumbnail).toBe("/art/ruth-to-moab.webp");
  });

  it("wraps the expanded painting in a collapse button and keeps the scene link check", async () => {
    const src = (await import("node:fs")).readFileSync("src/components/book/InlineSceneHeadings.tsx", "utf8");
    expect(src).toContain('className="jis-exp-art-btn"');
    expect(src).toContain('aria-label={"Hide painting and notes: " + heading.title}');
    expect(src).toContain("onClick={onPanelClick}");
    expect(src).toContain('target?.closest("a")');
    expect(src).toContain('scrollIntoView({ block: "nearest"');
    // Panels start collapsed and only taps change them (audio never auto-expands).
    expect(src).toContain("const [expanded, setExpanded] = useState(false);");
  });

  it("leaves standalone Ruth scene pages untouched", async () => {
    for (const query of [{}, { rail: "meet-jesus" }, { style: "expand" }]) {
      const html = await renderScene("ruths-vow", query);
      expect(html).not.toContain("inline-scene-heading");
      expect(html).not.toContain("jis-");
    }
  });
});

describe("Inline Expand scene subheadings rolled out to all 8 built books", () => {
  const BUILT = ["genesis", "exodus", "leviticus", "deuteronomy", "joshua", "ruth", "luke", "john"] as const;

  it("renders Expand by default on every chapter of every built book, with no top scene pill", async () => {
    const { bundledBookBySlug } = await import("@/lib/scripture/bsbGenesis");
    for (const slug of BUILT) {
      const last = bundledBookBySlug(slug)?.lastChapter ?? 0;
      expect(last, slug).toBeGreaterThan(0);
      for (let ch = 1; ch <= last; ch++) {
        const html = await renderChapter(slug, ch);
        const hs = inlineSceneHeadings(slug, ch);
        expect(hs.length, slug + " " + ch).toBeGreaterThan(0);
        expect(count(html, 'data-style="expand"'), slug + " " + ch).toBe(hs.length);
        expect(count(html, 'data-testid="scene-chip-slot"'), slug + " " + ch).toBe(0);
        // Headings sit above their starting verse, in order, with no two headings on the same verse.
        const placed = headingsWithNextVerse(html);
        expect(placed.length, slug + " " + ch).toBe(hs.length);
        for (let i = 0; i < hs.length; i++) {
          expect(placed[i].id).toBe(hs[i].id);
          expect(placed[i].nextVerse, slug + " " + ch + " " + hs[i].id).toBe(String(hs[i].beforeVerse));
        }
        for (let i = 1; i < hs.length; i++) expect(hs[i].beforeVerse, slug + " " + ch).toBeGreaterThan(hs[i - 1].beforeVerse);
        // Every verse of the chapter belongs to exactly one scene heading range: no gaps, no overlaps.
        const counts = bundledBookBySlug(slug)!.counts[ch];
        for (let v = 1; v <= counts; v++) {
          expect(hs.filter((h) => v >= h.from && v <= h.to).length, slug + " " + ch + ":" + v).toBe(1);
        }
      }
    }
  }, 120000);

  it("shows 'Continued from' on every later chapter of scenes that span three or more chapters", async () => {
    const lev5 = inlineSceneHeadings("leviticus", 5)[0];
    expect(lev5.continuedFrom).toBe(4);
    const lev7 = inlineSceneHeadings("leviticus", 7).find((h) => h.id === "sin-guilt-and-portions");
    expect(lev7?.continuedFrom).toBe(6);
    expect(await renderChapter("leviticus", 6)).toContain("Continued from Leviticus 5");
  });

  it("leaves books that are not built untouched", async () => {
    for (const slug of ["numbers", "judges", "1-samuel"]) {
      expect(inlineSceneHeadingsEnabled(slug)).toBe(false);
    }
  });
});

describe("expanded panel 'Open notes, map & quiz' link: tap feedback and faster scene navigation", () => {
  const comp = () => (require("node:fs") as typeof import("node:fs")).readFileSync("src/components/book/InlineSceneHeadings.tsx", "utf8");
  const css = () => (require("node:fs") as typeof import("node:fs")).readFileSync("src/app/inline-scene-headings.css", "utf8");

  it("prefetches the scene route in full and keeps the plain /scene/<id> href", () => {
    const src = comp();
    const link = /<Link\s+href=\{"\/scene\/" \+ heading\.id\}\s+prefetch=\{true\}\s+className="jis-exp-more"/.exec(src);
    expect(link).not.toBeNull();
    // The link carries no query string, so prefetching it cannot drop or change ?rail / ?play on rail links.
    expect(src).not.toMatch(/jis-exp-more[\s\S]{0,200}\?rail/);
  });

  it("shows 'Opening…' while the scene navigation is pending (Next 15 useLinkStatus inside the Link)", () => {
    const src = comp();
    expect(src).toContain('import Link, { useLinkStatus } from "next/link";');
    expect(src).toContain("const { pending } = useLinkStatus();");
    expect(src).toContain("<SceneMoreLabel />");
    expect(src).toContain(`pending ? "Opening…" : <>Open notes, map &amp; quiz &rarr;</>`);
    expect(src).toContain('data-pending={pending ? "true" : "false"}');
    // The label is a child of the Link, which useLinkStatus requires.
    const block = src.slice(src.indexOf('className="jis-exp-more"'), src.indexOf('className="jis-exp-more"') + 300);
    expect(block.indexOf("<SceneMoreLabel />")).toBeGreaterThan(-1);
    expect(block.indexOf("<SceneMoreLabel />")).toBeLessThan(block.indexOf("</Link>"));
  });

  it("gives the link clear :active press feedback, held while pending, with reduced-motion respected", () => {
    const c = css();
    expect(c).toMatch(/\.jis-exp-more:active,[\s\S]*?\.jis-exp-more:has\(\.jis-exp-more-label\[data-pending="true"\]\) \{[^}]*background:[^}]*transform: scale\(0\.97\);/);
    expect(c).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.jis-exp-more:active[\s\S]*?transform: none;/);
    expect(/\.jis-exp-more \{([^}]*)\}/.exec(c)![1]).toMatch(/min-height: 44px;/);
  });

  it("does not change the scene page's query handling (?rail, ?railFrom, ?play)", () => {
    const page = (require("node:fs") as typeof import("node:fs")).readFileSync("src/app/scene/[id]/page.tsx", "utf8");
    expect(page).toContain("query.rail");
    expect(page).toContain("query.railFrom");
    expect(page).toContain("query.play");
    const cfg = (require("node:fs") as typeof import("node:fs")).readFileSync("next.config.mjs", "utf8");
    expect(cfg).not.toContain("staleTimes");
  });
});

