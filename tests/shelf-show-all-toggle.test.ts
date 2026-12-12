import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { ScenesShelf, PeopleStrip } from "@/components/book/landing/LandingShelves";
import { readShelfShowAll, shelfShowAllKey, writeShelfShowAll } from "@/lib/shelfShowAll";

const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const shelves = read("src/components/book/landing/LandingShelves.tsx");

function fakeStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

const scenes = Array.from({ length: 17 }, (_, i) => ({
  id: `genesis-${i + 1}`,
  title: `Scene ${i + 1}`,
  reference: `Genesis ${i + 1}`,
  thumbnail: "",
  status: "built" as const,
}));

const people = Array.from({ length: 20 }, (_, i) => ({
  person: { id: `p${i}`, name: `Person ${i}`, role: "role" },
  portrait: null,
  initial: "P",
  href: `/person/genesis/p${i}`,
})) as unknown as Parameters<typeof PeopleStrip>[0]["rows"];

describe("UX finding 16: ultra-wide shelves expand and collapse", () => {
  it("keys the saved state per shelf and per book", () => {
    expect(shelfShowAllKey("scenes", "genesis")).not.toBe(shelfShowAllKey("people", "genesis"));
    expect(shelfShowAllKey("scenes", "genesis")).not.toBe(shelfShowAllKey("scenes", "ruth"));
  });

  it("remembers the last state for the session and defaults to collapsed", () => {
    const store = fakeStore();
    expect(readShelfShowAll("scenes", "genesis", store)).toBe(false);
    writeShelfShowAll("scenes", "genesis", true, store);
    expect(readShelfShowAll("scenes", "genesis", store)).toBe(true);
    expect(readShelfShowAll("people", "genesis", store)).toBe(false);
    expect(readShelfShowAll("scenes", "ruth", store)).toBe(false);
    writeShelfShowAll("scenes", "genesis", false, store);
    expect(readShelfShowAll("scenes", "genesis", store)).toBe(false);
  });

  it("survives blocked storage", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readShelfShowAll("scenes", "genesis", broken)).toBe(false);
    expect(() => writeShelfShowAll("scenes", "genesis", true, broken)).not.toThrow();
    expect(readShelfShowAll("scenes", "genesis", null)).toBe(false);
  });

  it("renders collapsed on the server, with the expand controls marked aria-expanded=false", () => {
    const s = renderToString(createElement(ScenesShelf, { slug: "genesis", scenes, chapterSceneIds: [], all: createElement("p", null, "ALL SCENES") }));
    expect(s.replace(/<!-- -->/g, "")).toContain("Show all 17 scenes");
    expect(s).toContain('aria-expanded="false"');
    expect(s).not.toContain("Show fewer");
    expect(s).not.toContain("ALL SCENES");

    const p = renderToString(createElement(PeopleStrip, { slug: "genesis", rows: people, all: createElement("p", null, "ALL PEOPLE") }));
    expect(p).toContain("more");
    expect(p).toContain('aria-expanded="false"');
    expect(p).not.toContain("Show fewer");
    expect(p).not.toContain("ALL PEOPLE");
  });

  it("is a toggle: both shelves can collapse again with a Show fewer button marked aria-expanded=true", () => {
    expect(shelves).not.toMatch(/setShowAll\(true\)/);
    expect(shelves.match(/Show fewer/g)?.length).toBe(2);
    expect(shelves.match(/aria-expanded="true"/g)?.length).toBe(2);
    expect(shelves.match(/onClick=\{toggle\}/g)?.length).toBe(4);
  });

  it("reads the saved state only after mount, so there is no hydration mismatch", () => {
    expect(shelves).toContain("useState(false)");
    expect(shelves).toMatch(/useEffect\(\(\) => \{\s*setShowAll\(readShelfShowAll\(shelf, slug\)\);/);
    expect(shelves).not.toMatch(/useState\(\(\) =>/);
  });

  it("leaves the Continue/Start link in the Chapters header follows the header wording (Continue <Book> <n>)", () => {
    const cards = read("src/components/book/landing/LandingChapterCards.tsx");
    expect(cards).toContain('{started ? "Continue" : "Start"} {bookName} {nextChapter}');
    expect(cards).toContain('data-testid="landing-chapters-continue"');
  });
});
