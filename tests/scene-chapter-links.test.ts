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

import ScenePage from "@/app/scene/[id]/page";
import ChapterPage from "@/app/book/[slug]/[chapter]/page";
import { readChapterLinkForScene, timelineLinkForBook } from "@/lib/readingEscapeLinks";
import { listBookSlugs, getRawBookIndex } from "@/lib/books";

type Query = Record<string, string | string[] | undefined>;

async function renderScene(id: string, query: Query = {}): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }), searchParams: Promise.resolve(query) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

async function renderChapter(slug: string, chapter: number, query: Query = {}): Promise<string> {
  const element = (await ChapterPage({
    params: Promise.resolve({ slug, chapter: String(chapter) }),
    searchParams: Promise.resolve(query),
  })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("scene page: Read <Book> <chapter> + separate Timeline link", () => {
  it("links John 2 (water into wine) to the chapter reader at the scene's first verse", async () => {
    const html = await renderScene("water-into-wine");
    expect(html).toContain('data-testid="scene-read-chapter"');
    expect(html).toMatch(/<a[^>]*data-testid="scene-read-chapter" href="\/book\/john\/2#v1"/);
    expect(html).toContain(">Read John 2</span>");
    expect(html).toMatch(/<a[^>]*data-testid="scene-timeline-link" href="\/timeline\?book=john&amp;view=whole#you-are-here"/);
    expect(html).toContain(">Timeline<");
  });

  it("opens a mid-chapter scene at its own starting verse", () => {
    expect(readChapterLinkForScene("creation-sky-sea-land")).toEqual({ href: "/book/genesis/1#v6", label: "Read Genesis 1" });
    expect(readChapterLinkForScene("east-of-eden")).toEqual({ href: "/book/genesis/3#v23", label: "Read Genesis 3" });
  });

  it("opens a scene that crosses chapters at its starting chapter and verse", () => {
    expect(readChapterLinkForScene("writing-in-the-dust")).toEqual({ href: "/book/john/7#v53", label: "Read John 7" });
    expect(readChapterLinkForScene("jacob-flees")).toEqual({ href: "/book/genesis/27#v41", label: "Read Genesis 27" });
  });

  it("gives every listed scene in every book a Read link to a real chapter and a Timeline link", () => {
    const bad: string[] = [];
    for (const slug of listBookSlugs()) {
      for (const entry of getRawBookIndex(slug)?.scenes ?? []) {
        const read = readChapterLinkForScene(entry.id);
        if (!read || !/^\/(book|read)\/[a-z0-9-]+\/\d+(#v\d+)?$/.test(read.href) || !read.label.startsWith("Read ")) {
          bad.push(`${slug} ${entry.id}: ${JSON.stringify(read)}`);
        }
      }
      if (!timelineLinkForBook(slug)) bad.push(`${slug}: no timeline`);
    }
    expect(bad).toEqual([]);
    expect(timelineLinkForBook("not-a-book")).toBeNull();
  });
});

describe("chapter page keeps the verse-aware View the scene chip, no duplicate controls", () => {
  it("keeps the chip and adds only one small Timeline link", async () => {
    // Inline scene headings (Dec 19, 2026, all 8 built books): chapters hide the top "View the scene"
    // pill, because the scene headings now sit inside the chapter. Timeline link stays.
    const html = await renderChapter("john", 2);
    expect(count(html, 'data-testid="scene-chip-slot"')).toBe(0);
    const genesis = await renderChapter("genesis", 1);
    expect(count(genesis, 'data-testid="scene-chip-slot"')).toBe(0);
    expect(count(html, 'data-testid="chapter-timeline-link"')).toBe(1);
    expect(html).toMatch(/<a[^>]*data-testid="chapter-timeline-link"[^>]* href="\/timeline\?book=john&amp;view=whole#you-are-here"/);
    // No reading-mode switcher and no reverse "Read" link on chapter pages.
    expect(html).not.toContain('data-testid="scene-read-chapter"');
    expect(html).not.toContain('data-testid="reading-mode-switcher"');
  });

  it("hides the duplicate chip slot on every built book, keeping one Timeline link", async () => {
    for (const [slug, chapter] of [["genesis", 1], ["luke", 1], ["exodus", 14], ["joshua", 1], ["ruth", 4], ["leviticus", 1], ["deuteronomy", 1]] as const) {
      const html = await renderChapter(slug, chapter);
      expect(count(html, 'data-testid="scene-chip-slot"'), slug).toBe(0);
      expect(count(html, 'data-testid="chapter-timeline-link"'), slug).toBe(1);
    }
  });
});

describe("hidden while the guided Meet Jesus rail is active", () => {
  it("hides both scene escape links with ?rail=meet-jesus on a rail scene", async () => {
    const plain = await renderScene("water-into-wine");
    expect(plain).toContain('data-testid="scene-escape-links"');
    const rail = await renderScene("water-into-wine", { rail: "meet-jesus" });
    expect(rail).toContain('data-testid="rail-pill"');
    expect(rail).not.toContain('data-testid="scene-escape-links"');
    expect(rail).not.toContain('data-testid="scene-read-chapter"');
    expect(rail).not.toContain('data-testid="scene-timeline-link"');
  });

  it("keeps the links on a scene that is not part of the rail, even with ?rail=meet-jesus", async () => {
    const html = await renderScene("creation-sky-sea-land", { rail: "meet-jesus" });
    expect(html).toContain('data-testid="scene-read-chapter"');
  });

  it("hides the chapter Timeline link with ?rail=meet-jesus and keeps the scene chip", async () => {
    const rail = await renderChapter("john", 2, { rail: "meet-jesus" });
    expect(rail).not.toContain('data-testid="chapter-timeline-link"');
    // John hides the scene chip in the inline-scene prototype; the rail still hides the Timeline link.
    expect(rail).not.toContain('data-testid="scene-chip-slot"');
  });
});
