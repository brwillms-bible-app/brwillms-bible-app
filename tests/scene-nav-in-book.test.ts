import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// The scene page is a server component; stub the Next.js runtime pieces it imports.
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {}, prefetch: () => {} }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

import ScenePage from "@/app/scene/[id]/page";
import { scenes } from "@/lib/content";
import { findBookScene, getRawBookIndex, listBookSlugs, sceneNavigation } from "@/lib/books";
import { sceneTeaching } from "@/lib/sceneTeaching";
import { scenesForChapter } from "@/lib/resumeChapter";

async function renderScene(id: string): Promise<string> {
  const element = (await ScenePage({ params: Promise.resolve({ id }) })) as ReactElement;
  return renderToStaticMarkup(createElement(() => element));
}

/** Book slug that owns a scene id: its book-index entry, else its scenes.json book. */
function bookOf(id: string): string | undefined {
  const found = findBookScene(id);
  if (found) return found.book.slug;
  const row = scenes.find((s) => s.id === id);
  if (!row) return undefined;
  return listBookSlugs().find((slug) => getRawBookIndex(slug)?.name === row.book) ?? row.book.toLowerCase();
}

function navLink(html: string, testId: "scene-prev" | "scene-next"): string | undefined {
  const m = html.match(new RegExp(`<a[^>]*data-testid="${testId}"[^>]*>`));
  return m?.[0].match(/href="\/scene\/([^"#?]+)/)?.[1];
}

describe("scene Previous/Next never crosses books", () => {
  it("keeps every scene's Previous and Next inside its own book", () => {
    const ids = new Set<string>(scenes.map((s) => s.id));
    for (const slug of listBookSlugs()) for (const e of getRawBookIndex(slug)?.scenes ?? []) ids.add(e.id);
    const crossings: string[] = [];
    for (const id of ids) {
      const own = bookOf(id);
      const nav = sceneNavigation(id);
      for (const [dir, entry] of [["prev", nav.prev], ["next", nav.next]] as const) {
        if (entry && bookOf(entry.id) !== own) crossings.push(`${id} (${own}) ${dir} -> ${entry.id} (${bookOf(entry.id)})`);
      }
    }
    expect(crossings).toEqual([]);
  });

  it("gives the old hidden-nav scenes in-book Previous and Next by verse", () => {
    const luke = sceneNavigation("shepherds-angels");
    expect(luke.hub?.slug).toBe("luke");
    expect(luke.prev?.id).toBe("luke-nativity");
    expect(luke.next?.id).toBe("luke-simeon-and-anna");

    const john = sceneNavigation("word-was-god");
    expect(john.hub?.slug).toBe("john");
    expect(john.prev).toBeUndefined();
    expect(john.next?.id).toBe("the-word-became-flesh");
  });

  it("renders in-book Previous and Next on both hidden-nav scene pages", async () => {
    const shepherds = await renderScene("shepherds-angels");
    expect(navLink(shepherds, "scene-prev")).toBe("luke-nativity");
    expect(navLink(shepherds, "scene-next")).toBe("luke-simeon-and-anna");

    const word = await renderScene("word-was-god");
    expect(navLink(word, "scene-prev")).toBeUndefined();
    expect(navLink(word, "scene-next")).toBe("the-word-became-flesh");
  });
});

describe("the old hidden-nav scenes stay out of the book sequences (they repeat listed scenes)", () => {
  it("keeps shepherds-angels (inside Luke 2:1-21) and word-was-god (inside John 1:1-18) off the book lists", () => {
    expect(getRawBookIndex("luke")!.scenes.some((s) => s.id === "shepherds-angels")).toBe(false);
    expect(getRawBookIndex("john")!.scenes.some((s) => s.id === "word-was-god")).toBe(false);
    for (const id of ["luke-birth-of-john", "luke-nativity", "luke-simeon-and-anna"]) {
      const nav = sceneNavigation(id);
      expect(nav.prev?.id).not.toBe("shepherds-angels");
      expect(nav.next?.id).not.toBe("shepherds-angels");
    }
    for (const id of ["the-word-became-flesh", "the-lamb-of-god"]) {
      const nav = sceneNavigation(id);
      expect(nav.prev?.id).not.toBe("word-was-god");
      expect(nav.next?.id).not.toBe("word-was-god");
    }
    expect(scenesForChapter("luke", 2).some((s) => s.id === "shepherds-angels")).toBe(false);
    expect(scenesForChapter("john", 1).some((s) => s.id === "word-was-god")).toBe(false);
  });
});

describe("Shepherds and Angels synopsis", () => {
  it("has a Luke synopsis in the style and length of the other Luke synopses", () => {
    const teaching = sceneTeaching("luke", "shepherds-angels");
    expect(teaching?.synopsis.trim().length ?? 0).toBeGreaterThan(0);
    const lengths = Object.entries(
      (getRawBookIndex("luke")!.scenes ?? []).map((e) => sceneTeaching("luke", e.id)?.synopsis.length ?? 0),
    ).map(([, n]) => n);
    const min = Math.min(...lengths.filter((n) => n > 0));
    const max = Math.max(...lengths);
    expect(teaching!.synopsis.length).toBeGreaterThanOrEqual(min);
    expect(teaching!.synopsis.length).toBeLessThanOrEqual(max);
  });

  it("shows the synopsis on the Shepherds and Angels scene page", async () => {
    const html = await renderScene("shepherds-angels");
    const synopsis = sceneTeaching("luke", "shepherds-angels")!.synopsis;
    expect(html).toContain('data-testid="scene-synopsis"');
    expect(html).toContain(synopsis.replace(/'/g, "&#x27;"));
  });
});
