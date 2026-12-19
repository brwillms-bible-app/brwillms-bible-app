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
  it("is enabled for John only", () => {
    expect(inlineSceneHeadingsEnabled("john")).toBe(true);
    for (const slug of listBookSlugs().filter((s) => s !== "john")) {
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

  it("gives each editorial heading a tappable art strip and a 'Notes, map & more' link to /scene/<id>", async () => {
    const html = await renderChapter("john", 2);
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

  it("leaves other books untouched (Genesis 1, Exodus 1, Luke 2)", async () => {
    for (const [slug, ch] of [["genesis", 1], ["exodus", 1], ["luke", 2]] as const) {
      const html = await renderChapter(slug, ch);
      expect(html).not.toContain(HEADING);
      expect(html).not.toContain("inline-scene");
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

  it("parses ?style=, defaulting to editorial", () => {
    expect(parseInlineSceneStyle(undefined)).toBe("editorial");
    expect(parseInlineSceneStyle("minimal")).toBe("minimal");
    expect(parseInlineSceneStyle("expand")).toBe("expand");
    expect(parseInlineSceneStyle("editorial")).toBe("editorial");
    expect(parseInlineSceneStyle("bogus")).toBe("editorial");
    expect(parseInlineSceneStyle(["expand"])).toBe("expand");
  });

  it("hides the duplicate top 'View the scene' pill on John chapters but keeps it on Genesis 1", async () => {
    for (const ch of [1, 2, 7, 8]) {
      const html = await renderChapter("john", ch);
      expect(html).not.toContain(CHIP);
      expect(html).not.toContain('data-testid="scene-chip-slot"');
    }
    expect(await renderChapter("genesis", 1)).toContain('data-testid="scene-chip-slot"');
  });

  it("renders editorial by default and for ?style=editorial", async () => {
    for (const q of [{}, { style: "editorial" }] as Query[]) {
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

  it("ignores ?style= on other books and on the Meet Jesus rail scene pages", async () => {
    for (const style of ["editorial", "minimal", "expand"]) {
      const gen = await renderChapter("genesis", 1, { style });
      expect(gen).not.toContain("inline-scene");
      expect(gen).not.toContain("jis-");
      const rail = await renderScene("water-into-wine", { rail: "meet-jesus", style });
      expect(rail).not.toContain("inline-scene-heading");
      expect(rail).not.toContain("jis-");
    }
  });
});
